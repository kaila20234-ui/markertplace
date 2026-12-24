import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatMoney as formatNaira } from "@/lib/format-money";
import { getCurrencyCode } from "@/lib/currency";
import DashboardShell from "@/components/DashboardShell";
import PayoutAccountForm from "@/components/PayoutAccountForm";
import { SELLER_LINKS } from "@/lib/seller-links";

export default async function PayoutAccountPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/sign-in");
  const userId = (session.user as any).id as string;

  const [orderItems, currencyCode] = await Promise.all([
    prisma.orderItem.findMany({
      where: { listing: { sellerId: userId } },
      include: { order: { select: { id: true, status: true, commissionKobo: true, totalKobo: true, updatedAt: true } } }
    }),
    getCurrencyCode()
  ]);

  // Group each seller's line items by their parent order so multi-seller carts split correctly.
  const byOrder = new Map<string, { status: string; myShareKobo: number; updatedAt: Date }>();
  for (const item of orderItems) {
    const commissionRate = item.order.commissionKobo / item.order.totalKobo;
    const lineShare = Math.round(item.priceKobo * item.quantity * (1 - commissionRate));
    const existing = byOrder.get(item.order.id);
    if (existing) existing.myShareKobo += lineShare;
    else byOrder.set(item.order.id, { status: item.order.status, myShareKobo: lineShare, updatedAt: item.order.updatedAt });
  }

  const rows = Array.from(byOrder.entries()).map(([orderId, data]) => ({ orderId, ...data }));
  const pendingKobo = rows.filter((r) => r.status === "PAID_IN_ESCROW" || r.status === "SHIPPED").reduce((s, r) => s + r.myShareKobo, 0);
  const releasedKobo = rows.filter((r) => r.status === "RELEASED").reduce((s, r) => s + r.myShareKobo, 0);

  return (
    <DashboardShell title="Seller dashboard" links={SELLER_LINKS} activeHref="/dashboard/seller/payout">
      <h1 className="font-display text-xl text-ink-900 mb-1">Payout account</h1>
      <p className="text-sm text-ink-500 mb-6 max-w-md">
        This is where escrow funds are sent once a buyer confirms delivery, minus the platform commission.
      </p>

      <div className="grid sm:grid-cols-2 gap-4 mb-6 max-w-md">
        <div className="card p-4">
          <p className="text-xs text-ink-400">Pending (in escrow)</p>
          <p className="font-display text-lg text-ink-900 mt-1">{formatNaira(pendingKobo, currencyCode)}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-ink-400">Released to you</p>
          <p className="font-display text-lg text-ink-900 mt-1">{formatNaira(releasedKobo, currencyCode)}</p>
        </div>
      </div>

      <div className="card p-5 max-w-md mb-6">
        <PayoutAccountForm />
      </div>

      <div className="max-w-md">
        <h2 className="label mb-2">Payout history</h2>
        <div className="space-y-1.5">
          {rows.slice(0, 10).map((row) => (
            <div key={row.orderId} className="flex items-center justify-between text-sm py-1.5 border-b border-ink-50">
              <span className="text-ink-500">Order #{row.orderId.slice(-8)}</span>
              <span className={row.status === "RELEASED" ? "text-ink-800" : "text-brass-600"}>
                {formatNaira(row.myShareKobo, currencyCode)}
              </span>
            </div>
          ))}
          {rows.length === 0 && <p className="text-sm text-ink-400">No sales yet.</p>}
        </div>
      </div>
    </DashboardShell>
  );
}
