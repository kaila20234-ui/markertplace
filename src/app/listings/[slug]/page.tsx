import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { storeUrl } from "@/lib/store-url";
import { formatMoney as formatNaira } from "@/lib/format-money";
import { getCurrencyCode } from "@/lib/currency";
import { serializeJsonLd } from "@/lib/structured-data";
import BuyActions from "@/components/BuyActions";
import AuctionPanel from "@/components/AuctionPanel";
import GroupBuyPanel from "@/components/GroupBuyPanel";
import ListingQA from "@/components/ListingQA";
import { getFrequentlyBoughtTogether } from "@/lib/frequently-bought-together";
import MakeOfferButton from "@/components/MakeOfferButton";
import WishlistButton from "@/components/WishlistButton";
import ReportButton from "@/components/ReportButton";
import ListingCard from "@/components/ListingCard";
import ListingMediaGallery from "@/components/ListingMediaGallery";

async function getListing(slug: string) {
  const include = {
    images: { orderBy: { position: "asc" as const } },
    seller: { select: { id: true, name: true, isVerified: true, location: true, customHandle: true } },
    category: true
  };
  const listing = await prisma.listing.findUnique({
    where: { slug },
    include
  });

  return listing ?? prisma.listing.findUnique({ where: { id: slug }, include });
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const [listing, currencyCode] = await Promise.all([getListing(slug), getCurrencyCode()]);
  if (!listing) return { title: "Listing not found" };

  const description = listing.description.slice(0, 155);
  const image = listing.images[0]?.url;

  return {
    title: `${listing.title} — ${formatNaira(listing.priceKobo, currencyCode)} | Marketplace`,
    description,
    openGraph: {
      title: listing.title,
      description,
      images: image ? [image] : undefined,
      type: "website"
    },
    twitter: {
      card: "summary_large_image",
      title: listing.title,
      description,
      images: image ? [image] : undefined
    }
  };
}

export default async function ListingDetailPage({
  params,
  searchParams
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ offerId?: string }>;
}) {
  const { slug } = await params;
  const { offerId } = await searchParams;
  const [listing, currencyCode, session] = await Promise.all([getListing(slug), getCurrencyCode(), getServerSession(authOptions)]);

  if (!listing || listing.status === "REMOVED") notFound();

  let acceptedOffer: { id: string; amountKobo: number } | null = null;
  if (offerId && session?.user) {
    const offer = await prisma.offer.findUnique({ where: { id: offerId } });
    if (
      offer &&
      offer.listingId === listing.id &&
      offer.buyerId === (session.user as any).id &&
      offer.status === "ACCEPTED" &&
      !offer.redeemedAt
    ) {
      acceptedOffer = { id: offer.id, amountKobo: offer.offerAmountKobo };
    }
  }

  const [relatedListings, frequentlyBoughtTogether] = await Promise.all([
    prisma.listing.findMany({
      where: { categoryId: listing.categoryId, status: "ACTIVE", id: { not: listing.id } },
      include: { images: { take: 1, orderBy: { position: "asc" } }, seller: { select: { name: true, isVerified: true } } },
      orderBy: [{ isBoosted: "desc" }, { createdAt: "desc" }],
      take: 4
    }),
    getFrequentlyBoughtTogether(listing.id)
  ]);

  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: listing.title,
    description: listing.description,
    image: listing.images.map((img) => img.url),
    offers: {
      "@type": "Offer",
      price: (listing.priceKobo / 100).toFixed(2),
      priceCurrency: currencyCode,
      availability: listing.quantity > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock"
    }
  };
  const productJsonLdText = serializeJsonLd(productJsonLd);

  return (
    <div>
      {/* eslint-disable-next-line react/no-danger */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: productJsonLdText }} />

      <div className="grid md:grid-cols-2 gap-10">
        <div>
          <ListingMediaGallery images={listing.images} videoUrl={listing.videoUrl} title={listing.title} />
        </div>

        <div>
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs text-ink-400 uppercase tracking-wide">{listing.category.name}</p>
              <h1 className="font-display text-2xl text-ink-900 mt-1.5">{listing.title}</h1>
            </div>
            <WishlistButton listingId={listing.id} />
          </div>
          <p className="font-display text-3xl text-ink-900 mt-3">{formatNaira(listing.priceKobo, currencyCode)}</p>

          <Link
            href={storeUrl(listing.seller)}
            className="mt-5 card p-3.5 flex items-center justify-between hover:border-brass-300 transition-colors"
          >
            <div>
              <p className="text-sm text-ink-800 flex items-center gap-1.5">
                {listing.seller.name}
                {listing.seller.isVerified && <span className="badge-verified">✓ Verified</span>}
              </p>
              <p className="text-xs text-ink-400 mt-0.5">{listing.seller.location}</p>
            </div>
            <span className="text-xs text-ink-500">View store →</span>
          </Link>

          <p className="text-sm text-ink-600 mt-5 leading-relaxed whitespace-pre-line">{listing.description}</p>

          {listing.isAuction && !acceptedOffer ? (
            <AuctionPanel
              listingId={listing.id}
              startingBidKobo={listing.startingBidKobo ?? listing.priceKobo}
              minBidIncrementKobo={listing.minBidIncrementKobo ?? 50000}
              auctionEndsAt={listing.auctionEndsAt!.toISOString()}
              auctionClosed={listing.auctionClosed}
              isOwnListing={session?.user ? (session.user as any).id === listing.seller.id : false}
            />
          ) : (
            <>
              <BuyActions
                listingId={listing.id}
                title={listing.title}
                priceKobo={listing.priceKobo}
                imageUrl={listing.images[0]?.url}
                sellerId={listing.seller.id}
                inStock={listing.quantity > 0}
                acceptedOffer={acceptedOffer}
                allowInstallments={listing.allowInstallments}
                depositPercent={listing.depositPercent}
              />

              {listing.quantity > 0 && !listing.isAuction && (
                <div className="mt-2.5">
                  <MakeOfferButton listingId={listing.id} priceKobo={listing.priceKobo} />
                </div>
              )}

              {!listing.isAuction && (
                <GroupBuyPanel listingId={listing.id} currentUserId={session?.user ? (session.user as any).id : undefined} />
              )}
            </>
          )}

          <ReportButton targetListingId={listing.id} />
        </div>
      </div>

      <ListingQA listingId={listing.id} isOwner={session?.user ? (session.user as any).id === listing.seller.id : false} />

      {frequentlyBoughtTogether.length > 0 && (
        <div className="mt-14">
          <h2 className="font-display text-lg text-ink-900 mb-4">Frequently bought together</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {frequentlyBoughtTogether.map((item) => (
              <ListingCard
                key={item.id}
                slug={item.slug}
                title={item.title}
                priceKobo={item.priceKobo}
                imageUrl={item.images[0]?.url}
                sellerName={item.seller.name}
                sellerVerified={item.seller.isVerified}
                isBoosted={item.isBoosted}
              />
            ))}
          </div>
        </div>
      )}

      {relatedListings.length > 0 && (
        <div className="mt-14">
          <h2 className="font-display text-lg text-ink-900 mb-4">You may also like</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {relatedListings.map((item) => (
              <ListingCard
                key={item.id}
                slug={item.slug}
                title={item.title}
                priceKobo={item.priceKobo}
                imageUrl={item.images[0]?.url}
                sellerName={item.seller.name}
                sellerVerified={item.seller.isVerified}
                isBoosted={item.isBoosted}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
