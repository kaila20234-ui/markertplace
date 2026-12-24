import { getOperationsShell, requireOperationsManager } from "@/lib/admin-guard";
import { prisma } from "@/lib/prisma";
import { formatMoney as formatNaira } from "@/lib/format-money";
import { getCurrencyCode } from "@/lib/currency";
import DashboardShell from "@/components/DashboardShell";

export default async function AdminPayoutsPage() {
  const shell = getOperationsShell(await requireOperationsManager());

  const [releasedOrders, currencyCode] = await Promise.all([
    prisma.order.findMany({
      where: { status: "RELEASED" },
      include: {
        items: { include: { listing: { include: { seller: { include: { payoutAccount: true } } } } } }
      },
      orderBy: { updatedAt: "desc" },
      take: 200
    }),
    getCurrencyCode()
  ]);

  // Surface any order where a seller in it never added a payout account —
  // their share of that sale never actually got transferred.
  const stuck: { orderId: string; sellerName: string; sellerId: string; amountKobo: number }[] = [];
  for (const order of releasedOrders) {
    const bySeller = new Map<string, { name: string; hasPayout: boolean; totalKobo: number }>();
    for (const item of order.items) {
      const sellerId = item.listing.sellerId;
      const lineTotal = item.priceKobo * item.quantity;
      const existing = bySeller.get(sellerId);
      if (existing) existing.totalKobo += lineTotal;
      else
        bySeller.set(sellerId, {
          name: item.listing.seller.name,
          hasPayout: Boolean(item.listing.seller.payoutAccount?.recipientCode),
          totalKobo: lineTotal
        });
    }
    for (const [sellerId, seller] of bySeller.entries()) {
      if (!seller.hasPayout) {
        stuck.push({ orderId: order.id, sellerName: seller.name, sellerId, amountKobo: seller.totalKobo });
      }
    }
  }

  return (
    <DashboardShell {...shell} activeHref="/dashboard/admin/payouts">
      <h1 className="font-display text-xl text-ink-900 mb-1">Stuck payouts</h1>
      <p className="text-sm text-ink-500 mb-6 max-w-md">
        These orders were released, but the seller had no payout account on file, so the
        transfer never went out. Follow up with them directly to add one — funds remain in
        the platform's Paystack balance until they do.
      </p>

      <div className="space-y-2">
        {stuck.map((row, i) => (
          <div key={i} className="card p-3.5 flex items-center justify-between">
            <div>
              <p className="text-sm text-ink-800">{row.sellerName}</p>
              <p className="text-xs text-ink-400">Order #{row.orderId.slice(-8)}</p>
            </div>
            <span className="text-sm font-medium text-ink-900">{formatNaira(row.amountKobo, currencyCode)}</span>
          </div>
        ))}
        {stuck.length === 0 && <p className="text-sm text-ink-400 py-10 text-center">No stuck payouts right now.</p>}
      </div>
    </DashboardShell>
  );
}
