import { getOperationsShell, requireOperationsManager } from "@/lib/admin-guard";
import { prisma } from "@/lib/prisma";
import DashboardShell from "@/components/DashboardShell";
import FlashSaleManager from "@/components/FlashSaleManager";

export default async function AdminFlashSalesPage() {
  const shell = getOperationsShell(await requireOperationsManager());

  const [sales, listings] = await Promise.all([
    prisma.flashSale.findMany({
      include: { listings: { include: { listing: { select: { title: true } } } } },
      orderBy: { startsAt: "desc" }
    }),
    prisma.listing.findMany({
      where: { status: "ACTIVE" },
      select: { id: true, title: true },
      orderBy: { createdAt: "desc" },
      take: 100
    })
  ]);

  return (
    <DashboardShell {...shell} activeHref="/dashboard/admin/flash-sales">
      <h1 className="font-display text-xl text-ink-900 mb-1">Flash sales</h1>
      <p className="text-sm text-ink-500 mb-6 max-w-md">
        Time-boxed, platform-curated sale events featured on the homepage.
      </p>
      <FlashSaleManager
        initialSales={sales.map((s) => ({
          id: s.id,
          title: s.title,
          startsAt: s.startsAt.toISOString(),
          endsAt: s.endsAt.toISOString(),
          isActive: s.isActive,
          listingCount: s.listings.length
        }))}
        listings={listings}
      />
    </DashboardShell>
  );
}
