import { redirect } from "next/navigation";
import Link from "next/link";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatMoney as formatNaira } from "@/lib/format-money";
import { getCurrencyCode } from "@/lib/currency";
import DashboardShell from "@/components/DashboardShell";
import ShipOrderButton from "@/components/ShipOrderButton";
import RequestBalanceButton from "@/components/RequestBalanceButton";
import { SELLER_LINKS } from "@/lib/seller-links";

export default async function SellerOrdersPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/sign-in");
  const userId = (session.user as any).id as string;

  const [orders, currencyCode] = await Promise.all([
    prisma.order.findMany({
      where: { items: { some: { listing: { sellerId: userId } } } },
      include: {
        items: { include: { listing: true } },
        buyer: { select: { name: true } },
        installments: true,
        pickupPoint: { select: { name: true } }
      },
      orderBy: { createdAt: "desc" }
    }),
    getCurrencyCode()
  ]);

  return (
    <DashboardShell title="Seller dashboard" links={SELLER_LINKS} activeHref="/dashboard/seller/orders">
      <h1 className="font-display text-xl text-ink-900 mb-6">Orders</h1>

      <div className="space-y-2.5">
        {orders.map((order) => {
          const balance = order.installments.find((i) => i.kind === "BALANCE");
          return (
            <div key={order.id} className="card p-4">
              <div className="flex items-center justify-between mb-2">
                <div>
                  <Link href={`/orders/${order.id}`} className="text-sm text-ink-800 hover:underline">
                    Order #{order.id.slice(-8)}
                  </Link>
                  <p className="text-xs text-ink-400">
                    Buyer: {order.buyer.name}
                    {order.deliveryMethod === "PICKUP" && order.pickupPoint && ` · Pickup at ${order.pickupPoint.name}`}
                  </p>
                </div>
                <span
                  className={
                    order.status === "RELEASED"
                      ? "badge-status-active"
                      : order.status === "DISPUTED"
                        ? "badge-status-danger"
                        : "badge-status-pending"
                  }
                >
                  {order.status.replace(/_/g, " ").toLowerCase()}
                </span>
              </div>
              <div className="text-xs text-ink-500 space-y-0.5 mb-3">
                {order.items.map((item) => (
                  <p key={item.id}>
                    {item.listing.title} × {item.quantity}
                  </p>
                ))}
              </div>
              {order.paymentPlan === "DEPOSIT_BALANCE" && (
                <p className="text-xs text-brass-700 mb-2">
                  Installment order · balance {balance?.status === "PAID" ? "paid" : balance?.paystackRef ? "requested" : "not yet requested"}
                </p>
              )}
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-ink-900">{formatNaira(order.totalKobo - order.commissionKobo, currencyCode)} <span className="text-xs text-ink-400 font-normal">to you after commission</span></p>
                <div className="flex gap-2">
                  {order.status === "PARTIALLY_PAID" && !balance?.paystackRef && (
                    <RequestBalanceButton orderId={order.id} />
                  )}
                  {order.status === "PAID_IN_ESCROW" && <ShipOrderButton orderId={order.id} />}
                </div>
              </div>
            </div>
          );
        })}
        {orders.length === 0 && <p className="text-sm text-ink-400 py-10 text-center">No orders yet.</p>}
      </div>
    </DashboardShell>
  );
}
