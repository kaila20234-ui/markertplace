import { notFound } from "next/navigation";
import Image from "next/image";
import { prisma } from "@/lib/prisma";
import { getSellerMilestones, getSellerResponseTime } from "@/lib/seller-badges";
import ListingCard from "@/components/ListingCard";
import FollowStoreButton from "@/components/FollowStoreButton";
import ReportButton from "@/components/ReportButton";

export default async function StorefrontView({ sellerId }: { sellerId: string }) {
  const seller = await prisma.user.findUnique({
    where: { id: sellerId },
    include: {
      listings: {
        where: { status: "ACTIVE" },
        include: { images: { take: 1, orderBy: { position: "asc" } }, collection: true },
        orderBy: [{ isPinned: "desc" }, { createdAt: "desc" }]
      },
      subscriptions: {
        where: { status: "ACTIVE" },
        include: { plan: true },
        orderBy: { startedAt: "desc" },
        take: 1
      }
    }
  });

  if (!seller) notFound();

  // Fire-and-forget analytics log — doesn't block the page render.
  prisma.storefrontView.create({ data: { sellerId: seller.id } }).catch(() => {});

  const plan = seller.subscriptions[0]?.plan;
  const [milestones, responseTime] = await Promise.all([
    getSellerMilestones(seller.id),
    getSellerResponseTime(seller.id)
  ]);

  const hasCustomBanner = plan && ["Basic", "Pro", "Premium"].includes(plan.name);
  const accent = seller.accentColor || "#c89b3c";

  const pinnedListings = seller.listings.filter((l) => l.isPinned);
  const collectionsMap = new Map<string, { name: string; listings: typeof seller.listings }>();
  const uncategorized: typeof seller.listings = [];
  for (const listing of seller.listings) {
    if (listing.isPinned) continue;
    if (listing.collection) {
      const existing = collectionsMap.get(listing.collection.id);
      if (existing) existing.listings.push(listing);
      else collectionsMap.set(listing.collection.id, { name: listing.collection.name, listings: [listing] });
    } else {
      uncategorized.push(listing);
    }
  }

  return (
    <div style={{ "--store-accent": accent } as React.CSSProperties}>
      {seller.announcementActive && seller.announcementText && (
        <div
          className="rounded-xl px-4 py-2.5 text-sm text-center mb-4 text-white"
          style={{ backgroundColor: accent }}
        >
          {seller.announcementText}
        </div>
      )}

      <div className="relative h-28 rounded-2xl mb-[-2.5rem] overflow-hidden bg-ink-100">
        {seller.storeBannerVideoUrl ? (
          <video src={seller.storeBannerVideoUrl} className="w-full h-full object-cover" autoPlay loop muted playsInline />
        ) : seller.storeBannerUrl ? (
          <Image src={seller.storeBannerUrl} alt="" fill className="object-cover" />
        ) : (
          <div className="w-full h-full bg-ink-900" />
        )}
      </div>

      <div className="card p-6 relative">
        <div className="flex items-start justify-between">
          <div className="h-16 w-16 rounded-2xl bg-ink-50 border-2 border-surface -mt-14 flex items-center justify-center font-display text-2xl text-ink-600 shadow-soft">
            {seller.name.charAt(0)}
          </div>
          <FollowStoreButton sellerId={seller.id} />
        </div>

        <div className="mt-3 flex items-center gap-2 flex-wrap">
          <h1 className="font-display text-xl text-ink-900">{seller.name}</h1>
          {seller.isVerified && <span className="badge-verified">✓ Verified</span>}
          {milestones.tier && (
            <span
              className="badge"
              style={{
                backgroundColor: milestones.tier === "Gold" ? "#fef3c7" : milestones.tier === "Silver" ? "#f1f5f9" : "#fef2e2",
                color: milestones.tier === "Gold" ? "#92400e" : milestones.tier === "Silver" ? "#475569" : "#9a3412"
              }}
            >
              {milestones.tier} seller
            </span>
          )}
        </div>
        <p className="text-xs text-ink-400 mt-1">
          {seller.location ?? "Location not set"} · Member since {seller.createdAt.getFullYear()}
        </p>

        {(milestones.badges.length > 0 || responseTime) && (
          <div className="flex flex-wrap gap-1.5 mt-3">
            {milestones.badges.map((badge) => (
              <span key={badge} className="badge" style={{ backgroundColor: `${accent}1a`, color: accent }}>
                {badge}
              </span>
            ))}
            {responseTime && (
              <span className="badge bg-ink-50 text-ink-600">{responseTime}</span>
            )}
          </div>
        )}

        {hasCustomBanner && seller.storyText && (
          <div className="mt-5 flex gap-4 items-start max-w-xl">
            {seller.storyImageUrl && (
              <div className="h-16 w-16 rounded-xl overflow-hidden relative shrink-0 bg-ink-50">
                <Image src={seller.storyImageUrl} alt="" fill className="object-cover" />
              </div>
            )}
            <p className="text-sm text-ink-600 leading-relaxed">{seller.storyText}</p>
          </div>
        )}

        <div className="grid grid-cols-3 gap-3 mt-5 max-w-md">
          <div className="bg-ink-50 rounded-xl p-3 text-center">
            <p className="font-display text-lg text-ink-900">{seller.listings.length}</p>
            <p className="text-[11px] text-ink-400">Listings</p>
          </div>
          <div className="bg-ink-50 rounded-xl p-3 text-center">
            <p className="font-display text-lg text-ink-900">{milestones.avgRating?.toFixed(1) ?? "—"}</p>
            <p className="text-[11px] text-ink-400">{milestones.reviewCount} reviews</p>
          </div>
          <div className="bg-ink-50 rounded-xl p-3 text-center">
            <p className="font-display text-lg text-ink-900">{milestones.followerCount}</p>
            <p className="text-[11px] text-ink-400">Followers</p>
          </div>
        </div>

        <ReportButton targetUserId={seller.id} />
      </div>

      {pinnedListings.length > 0 && (
        <div className="mt-8">
          <h2 className="font-display text-lg text-ink-900 mb-4">Featured</h2>
          <div className={`grid grid-cols-2 gap-4 ${seller.layoutStyle === "magazine" ? "sm:grid-cols-2" : "sm:grid-cols-4"}`}>
            {pinnedListings.map((listing) => (
              <ListingCard
                key={listing.id}
                slug={listing.slug}
                title={listing.title}
                priceKobo={listing.priceKobo}
                imageUrl={listing.images[0]?.url}
                sellerName={seller.name}
                sellerVerified={seller.isVerified}
                isBoosted={listing.isBoosted}
              />
            ))}
          </div>
        </div>
      )}

      {Array.from(collectionsMap.values()).map((collection) => (
        <div key={collection.name} className="mt-8">
          <h2 className="font-display text-lg text-ink-900 mb-4">{collection.name}</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {collection.listings.map((listing) => (
              <ListingCard
                key={listing.id}
                slug={listing.slug}
                title={listing.title}
                priceKobo={listing.priceKobo}
                imageUrl={listing.images[0]?.url}
                sellerName={seller.name}
                sellerVerified={seller.isVerified}
                isBoosted={listing.isBoosted}
              />
            ))}
          </div>
        </div>
      ))}

      <div className="mt-8">
        <h2 className="font-display text-lg text-ink-900 mb-4">
          {collectionsMap.size > 0 || pinnedListings.length > 0 ? "More from this store" : `Listings (${seller.listings.length})`}
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {uncategorized.map((listing) => (
            <ListingCard
              key={listing.id}
              slug={listing.slug}
              title={listing.title}
              priceKobo={listing.priceKobo}
              imageUrl={listing.images[0]?.url}
              sellerName={seller.name}
              sellerVerified={seller.isVerified}
              isBoosted={listing.isBoosted}
            />
          ))}
          {seller.listings.length === 0 && (
            <p className="text-sm text-ink-400 col-span-full py-10 text-center">
              This seller has no active listings right now.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
