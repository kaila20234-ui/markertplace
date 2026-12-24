import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import DashboardShell from "@/components/DashboardShell";
import { SELLER_LINKS } from "@/lib/seller-links";
import BundleManager from "@/components/BundleManager";

export default async function BundlesPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/sign-in");
  const userId = (session.user as any).id as string;

  const [bundles, listings] = await Promise.all([
    prisma.bundle.findMany({
      where: { sellerId: userId },
      include: { listings: { include: { listing: { select: { title: true } } } } },
      orderBy: { createdAt: "desc" }
    }),
    prisma.listing.findMany({
      where: { sellerId: userId, status: "ACTIVE" },
      select: { id: true, title: true },
      orderBy: { createdAt: "desc" }
    })
  ]);

  return (
    <DashboardShell title="Seller dashboard" links={SELLER_LINKS} activeHref="/dashboard/seller/bundles">
      <h1 className="font-display text-xl text-ink-900 mb-1">Bundle deals</h1>
      <p className="text-sm text-ink-500 mb-6 max-w-md">
        Group your own listings together with a discount for buying the set.
      </p>
      <BundleManager
        initialBundles={bundles.map((b) => ({
          id: b.id,
          name: b.name,
          discountPercent: b.discountPercent,
          isActive: b.isActive,
          items: b.listings.map((l) => l.listing.title)
        }))}
        listings={listings}
      />
    </DashboardShell>
  );
}
