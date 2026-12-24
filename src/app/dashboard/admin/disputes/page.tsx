import { getOperationsShell, requireOperationsManager } from "@/lib/admin-guard";
import { prisma } from "@/lib/prisma";
import { formatMoney as formatNaira } from "@/lib/format-money";
import { getCurrencyCode } from "@/lib/currency";
import DashboardShell from "@/components/DashboardShell";
import DisputeResolutionButtons from "@/components/DisputeResolutionButtons";

export default async function AdminDisputesPage() {
  const shell = getOperationsShell(await requireOperationsManager());

  const [disputes, currencyCode] = await Promise.all([
    prisma.order.findMany({
      where: { status: "DISPUTED" },
      include: {
        buyer: { select: { name: true } },
        items: { include: { listing: { select: { title: true } } } },
        escrow: true
      },
      orderBy: { createdAt: "desc" }
    }),
    getCurrencyCode()
  ]);

  return (
    <DashboardShell {...shell} activeHref="/dashboard/admin/disputes">
      <h1 className="font-display text-xl text-ink-900 mb-6">Disputes ({disputes.length})</h1>

      <div className="space-y-3">
        {disputes.map((order) => (
          <div key={order.id} className="card p-4">
            <div className="flex items-center justify-between mb-2">
              <a href={`/orders/${order.id}`} className="text-sm text-ink-800 hover:underline">
                Order #{order.id.slice(-8)} · {order.buyer.name}
              </a>
              <span className="text-sm font-medium text-ink-900">{formatNaira(order.totalKobo, currencyCode)}</span>
            </div>
            <p className="text-xs text-ink-500 mb-1">
              {order.items.map((i) => i.listing.title).join(", ")}
            </p>
            {order.escrow?.disputeReason && (
              <p className="text-xs text-ink-600 bg-ink-50 rounded-lg p-2.5 mt-2 mb-3">
                "{order.escrow.disputeReason}"
              </p>
            )}
            <div className="flex items-center justify-between">
              <a href={`/orders/${order.id}`} className="text-xs text-ink-500 underline">
                Open mediation chat
              </a>
              <DisputeResolutionButtons orderId={order.id} />
            </div>
          </div>
        ))}
        {disputes.length === 0 && <p className="text-sm text-ink-400 py-10 text-center">No open disputes.</p>}
      </div>
    </DashboardShell>
  );
}
