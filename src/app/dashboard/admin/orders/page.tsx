import { getOperationsShell, requireOperationsManager } from "@/lib/admin-guard";
import { prisma } from "@/lib/prisma";
import { formatMoney as formatNaira } from "@/lib/format-money";
import { getCurrencyCode } from "@/lib/currency";
import DashboardShell from "@/components/DashboardShell";

const STATUSES = ["ALL", "PENDING_PAYMENT", "PAID_IN_ESCROW", "SHIPPED", "RELEASED", "DISPUTED", "REFUNDED", "CANCELED"];

export default async function AdminOrdersPage({
  searchParams
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const shell = getOperationsShell(await requireOperationsManager());
  const { status } = await searchParams;
  const activeStatus = status && STATUSES.includes(status) ? status : "ALL";

  const [orders, currencyCode] = await Promise.all([
    prisma.order.findMany({
      where: activeStatus === "ALL" ? {} : { status: activeStatus as any },
      include: {
        buyer: { select: { name: true, email: true } },
        items: { include: { listing: { select: { title: true } } } }
      },
      orderBy: { createdAt: "desc" },
      take: 200
    }),
    getCurrencyCode()
  ]);

  return (
    <DashboardShell {...shell} activeHref="/dashboard/admin/orders">
      <div className="flex items-center justify-between mb-4">
        <h1 className="font-display text-xl text-ink-900">Orders ({orders.length})</h1>
        <a href={`/api/admin/orders/export?status=${activeStatus}`} className="btn-ghost btn-sm">
          Export CSV
        </a>
      </div>

      <div className="flex flex-wrap gap-1.5 mb-5">
        {STATUSES.map((s) => (
          <a
            key={s}
            href={`/dashboard/admin/orders?status=${s}`}
            className={s === activeStatus ? "badge-status-active" : "badge bg-ink-50 text-ink-500"}
          >
            {s.replace(/_/g, " ").toLowerCase()}
          </a>
        ))}
      </div>

      <div className="space-y-2">
        {orders.map((order) => (
          <div key={order.id} className="card p-3.5 flex items-center gap-3">
            <div className="flex-1 min-w-0">
              <p className="text-sm text-ink-800 truncate">
                {order.items.map((i) => i.listing.title).join(", ")}
              </p>
              <p className="text-xs text-ink-400">
                {order.buyer.name} · {order.createdAt.toLocaleDateString()}
              </p>
            </div>
            <span className="text-sm text-ink-700">{formatNaira(order.totalKobo, currencyCode)}</span>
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
        ))}
        {orders.length === 0 && <p className="text-sm text-ink-400 py-10 text-center">No orders in this status.</p>}
      </div>
    </DashboardShell>
  );
}
