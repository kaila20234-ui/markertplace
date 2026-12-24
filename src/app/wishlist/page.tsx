import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import ListingCard from "@/components/ListingCard";
import { requirePageRole } from "@/lib/account-access";
import BuyerProfileShell from "@/components/BuyerProfileShell";

export default async function WishlistPage() {
  await requirePageRole("BUYER");
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/sign-in");
  const userId = (session.user as any).id as string;

  const items = await prisma.wishlistItem.findMany({
    where: { userId },
    include: {
      listing: {
        include: {
          images: { take: 1, orderBy: { position: "asc" } },
          seller: { select: { name: true, isVerified: true } }
        }
      }
    },
    orderBy: { createdAt: "desc" }
  });

  return (
    <BuyerProfileShell activeHref="/wishlist">
      <div>
        <div className="flex items-center justify-between mb-6">
          <h1 className="font-display text-xl text-ink-900">Your wishlist</h1>
          <a href="/saved-searches" className="text-xs text-ink-500 hover:text-ink-800 underline">
            Manage saved searches
          </a>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {items.map(
            (item) =>
              item.listing.status === "ACTIVE" && (
                <ListingCard
                  key={item.id}
                  slug={item.listing.slug}
                  title={item.listing.title}
                  priceKobo={item.listing.priceKobo}
                  imageUrl={item.listing.images[0]?.url}
                  sellerName={item.listing.seller.name}
                  sellerVerified={item.listing.seller.isVerified}
                  isBoosted={item.listing.isBoosted}
                />
              )
          )}
          {items.length === 0 && (
            <p className="text-sm text-ink-400 py-16 text-center col-span-full">
              Nothing saved yet — tap the heart on any listing to add it here.
            </p>
          )}
        </div>
      </div>
    </BuyerProfileShell>
  );
}
