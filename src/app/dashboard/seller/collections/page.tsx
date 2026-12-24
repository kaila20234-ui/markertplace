import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import DashboardShell from "@/components/DashboardShell";
import { SELLER_LINKS } from "@/lib/seller-links";
import { getStorefrontFeatures } from "@/lib/storefront-tier";
import CollectionsManager from "@/components/CollectionsManager";

export default async function CollectionsPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/sign-in");
  const userId = (session.user as any).id as string;

  const [collections, listings, subscription] = await Promise.all([
    prisma.storefrontCollection.findMany({
      where: { sellerId: userId },
      orderBy: { position: "asc" }
    }),
    prisma.listing.findMany({
      where: { sellerId: userId, status: "ACTIVE" },
      select: { id: true, title: true, collectionId: true, isPinned: true },
      orderBy: { createdAt: "desc" }
    }),
    prisma.subscription.findFirst({
      where: { userId, status: "ACTIVE" },
      include: { plan: true },
      orderBy: { startedAt: "desc" }
    })
  ]);

  const features = getStorefrontFeatures(subscription?.plan.name);

  return (
    <DashboardShell title="Seller dashboard" links={SELLER_LINKS} activeHref="/dashboard/seller/collections">
      <h1 className="font-display text-xl text-ink-900 mb-1">Collections &amp; pinned products</h1>
      <p className="text-sm text-ink-500 mb-6 max-w-md">
        Group your products into named shelves, and pin your best {`4`} items to the top of
        your storefront.
      </p>
      <CollectionsManager
        initialCollections={collections}
        initialListings={listings}
        collectionsEnabled={features.collections}
        pinningEnabled={features.pinnedProducts}
      />
    </DashboardShell>
  );
}
