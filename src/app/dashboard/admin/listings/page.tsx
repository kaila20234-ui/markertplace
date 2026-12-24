import { getOperationsShell, requireOperationsManager } from "@/lib/admin-guard";
import { prisma } from "@/lib/prisma";
import { getCurrencyCode } from "@/lib/currency";
import DashboardShell from "@/components/DashboardShell";
import BulkListingList from "@/components/BulkListingList";

export default async function AdminListingsPage() {
  const shell = getOperationsShell(await requireOperationsManager());

  const [listings, currencyCode] = await Promise.all([
    prisma.listing.findMany({
      where: { status: { not: "REMOVED" } },
      orderBy: { createdAt: "desc" },
      include: { seller: { select: { name: true } } },
      take: 100
    }),
    getCurrencyCode()
  ]);

  return (
    <DashboardShell {...shell} activeHref="/dashboard/admin/listings">
      <h1 className="font-display text-xl text-ink-900 mb-6">Listings ({listings.length})</h1>
      <BulkListingList
        listings={listings.map((l) => ({
          id: l.id,
          title: l.title,
          priceKobo: l.priceKobo,
          status: l.status,
          sellerName: l.seller.name
        }))}
        currencyCode={currencyCode}
      />
    </DashboardShell>
  );
}
