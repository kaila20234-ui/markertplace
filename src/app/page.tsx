import Link from "next/link";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import ListingCard from "@/components/ListingCard";
import StorefrontView from "@/components/StorefrontView";
import LocationPicker from "@/components/LocationPicker";
import FlashSaleCountdown from "@/components/FlashSaleCountdown";
import { storeUrl } from "@/lib/store-url";
import { getWhiteLabelSeller } from "@/lib/white-label";

export const revalidate = 60;

const CATEGORY_ICONS: Record<string, string> = {
  "Electronics": "◧",
  "Fashion": "◐",
  "Home & Furniture": "◫",
  "Vehicles": "◔",
  "Beauty & Health": "✦",
  "Phones & Tablets": "▤"
};

export default async function HomePage() {
  // A seller on the Premium plan can point their own verified domain at the platform —
  // if this request arrived on one of those domains, show their storefront instead of
  // the normal homepage. The layout has already swapped in the white-label header/footer.
  const whiteLabelSeller = await getWhiteLabelSeller();
  if (whiteLabelSeller) return <StorefrontView sellerId={whiteLabelSeller.id} />;

  const preferredLocation = (await cookies()).get("pref_location")?.value ?? null;
  const now = new Date();

  const [categories, recentListings, featuredSellers, activeFlashSale] = await Promise.all([
    prisma.category.findMany({ where: { parentId: null }, take: 6 }),
    prisma.listing.findMany({
      where: {
        status: "ACTIVE",
        ...(preferredLocation && { location: { contains: preferredLocation, mode: "insensitive" } })
      },
      orderBy: [{ isBoosted: "desc" }, { createdAt: "desc" }],
      take: 8,
      include: {
        images: { take: 1, orderBy: { position: "asc" } },
        seller: { select: { name: true, isVerified: true } }
      }
    }),
    prisma.user.findMany({
      where: { listings: { some: { status: "ACTIVE" } } },
      take: 4,
      select: { id: true, name: true, isVerified: true, location: true, customHandle: true }
    }),
    prisma.flashSale.findFirst({
      where: { isActive: true, startsAt: { lte: now }, endsAt: { gte: now } },
      include: {
        listings: {
          include: {
            listing: {
              select: {
                slug: true,
                title: true,
                priceKobo: true,
                isBoosted: true,
                images: { take: 1, orderBy: { position: "asc" } },
                seller: { select: { name: true, isVerified: true } }
              }
            }
          }
        }
      }
    })
  ]);

  return (
    <div className="space-y-16">
      <section className="rounded-3xl bg-ink-900 text-canvas px-8 sm:px-14 py-10 sm:py-16 relative overflow-hidden">
        <div className="relative z-10 max-w-lg">
          <p className="text-brass-300 text-xs tracking-[0.2em] uppercase mb-4">Nigeria's trusted marketplace</p>
          <h1 className="font-display text-3xl sm:text-4xl leading-tight mb-4">
            Find anything, from anyone, near you
          </h1>
          <p className="text-ink-200 text-sm sm:text-base mb-5 leading-relaxed">
            Buy and sell with confidence. Every purchase is protected by escrow —
            your money stays safe until you confirm delivery.
          </p>
          <form action="/search" className="flex gap-2 max-w-md mb-4">
            <input
              name="query"
              placeholder="Search products, brands, sellers"
              className="flex-1 rounded-full px-4 py-3 text-sm text-ink-900 focus:outline-none focus:ring-2 focus:ring-brass-300"
            />
            <button type="submit" className="btn-accent">
              Search
            </button>
          </form>
          <LocationPicker currentLocation={preferredLocation} />
        </div>
        <div
          aria-hidden
          className="absolute -right-16 -bottom-24 w-80 h-80 rounded-full bg-brass-400/10 blur-3xl"
        />
        <div
          aria-hidden
          className="absolute right-10 top-6 w-40 h-40 rounded-full border border-brass-300/20"
        />
        <nav
          aria-label="Create an account"
          className="relative z-10 mt-3 flex w-full flex-wrap justify-end gap-2 sm:absolute sm:right-10 sm:top-48 sm:mt-0 sm:w-52 sm:flex-col sm:items-end"
        >
          <Link
            href="/sign-up"
            className="rounded-full border border-brass-300/40 px-5 py-3 text-base font-medium text-brass-300 transition-colors hover:border-brass-300 hover:bg-ink-800 hover:text-brass-200"
          >
            Register as buyer
          </Link>
          <Link
            href="/seller-sign-up"
            className="rounded-full border border-brass-300/40 px-5 py-3 text-base font-medium text-brass-300 transition-colors hover:border-brass-300 hover:bg-ink-800 hover:text-brass-200"
          >
            Register as seller
          </Link>
        </nav>
      </section>

      {activeFlashSale && (
        <section>
          <div className="rounded-2xl bg-ink-900 text-canvas p-5 mb-4 flex items-center justify-between flex-wrap gap-2">
            <div>
              <p className="font-display text-lg">{activeFlashSale.title}</p>
              <p className="text-xs text-brass-300">Prices below are already discounted</p>
            </div>
            <p className="text-sm">
              Ends in <FlashSaleCountdown endsAt={activeFlashSale.endsAt.toISOString()} />
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {activeFlashSale.listings.map((entry) => (
              <ListingCard
                key={entry.id}
                slug={entry.listing.slug}
                title={entry.listing.title}
                priceKobo={Math.round(entry.listing.priceKobo * (1 - entry.discountPercent / 100))}
                imageUrl={entry.listing.images[0]?.url}
                sellerName={entry.listing.seller.name}
                sellerVerified={entry.listing.seller.isVerified}
                isBoosted={entry.listing.isBoosted}
              />
            ))}
          </div>
        </section>
      )}

      <section>
        <h2 className="font-display text-xl text-ink-900 mb-4">Browse categories</h2>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
          {categories.map((category) => (
            <Link
              key={category.id}
              href={`/search?category=${category.slug}`}
              className="card p-4 text-center hover:border-brass-300 hover:-translate-y-0.5 transition-all"
            >
              <span className="text-xl text-ink-700 block mb-1.5">{CATEGORY_ICONS[category.name] ?? "◆"}</span>
              <span className="text-xs text-ink-700">{category.name}</span>
            </Link>
          ))}
        </div>
      </section>

      {featuredSellers.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-xl text-ink-900">Featured stores</h2>
            <span className="text-xs text-ink-400">Premium and Pro sellers</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {featuredSellers.map((seller) => (
              <Link key={seller.id} href={storeUrl(seller)} className="card p-4 text-center">
                <div className="h-10 w-10 rounded-full bg-ink-100 mx-auto mb-2 flex items-center justify-center font-display text-ink-600">
                  {seller.name.charAt(0)}
                </div>
                <p className="text-sm text-ink-800 truncate">{seller.name}</p>
                {seller.isVerified ? (
                  <span className="text-[11px] text-ink-600">✓ Verified</span>
                ) : (
                  <span className="text-[11px] text-ink-300">New seller</span>
                )}
              </Link>
            ))}
          </div>
        </section>
      )}

      <section>
        <h2 className="font-display text-xl text-ink-900 mb-4">
          {preferredLocation ? `Recent listings near ${preferredLocation}` : "Recent listings"}
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {recentListings.map((listing) => (
            <ListingCard
              key={listing.id}
              slug={listing.slug}
              title={listing.title}
              priceKobo={listing.priceKobo}
              imageUrl={listing.images[0]?.url}
              sellerName={listing.seller.name}
              sellerVerified={listing.seller.isVerified}
              isBoosted={listing.isBoosted}
            />
          ))}
          {recentListings.length === 0 && (
            <p className="text-sm text-ink-400 col-span-full py-10 text-center">
              {preferredLocation ? (
                <>No listings near {preferredLocation} yet — try clearing your location filter.</>
              ) : (
                <>
                  No listings yet — be the first to{" "}
                  <Link href="/seller-sign-up" className="underline text-ink-700">
                    list a product
                  </Link>
                  .
                </>
              )}
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
