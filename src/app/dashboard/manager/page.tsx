import { requireManager, MANAGER_LINKS } from "@/lib/manager-guard";
import { prisma } from "@/lib/prisma";
import { formatMoney } from "@/lib/format-money";
import { getCurrencyCode } from "@/lib/currency";
import DashboardShell from "@/components/DashboardShell";

export default async function ManagerOverviewPage() {
  await requireManager();

  const [activeListings, userCount, pendingVerifications, disputedOrders, pendingReports, orders, currencyCode] =
    await Promise.all([
      prisma.listing.count({ where: { status: "ACTIVE" } }),
      prisma.user.count(),
      prisma.verificationDocument.count({ where: { status: "PENDING" } }),
      prisma.order.count({ where: { status: "DISPUTED" } }),
      prisma.report.count({ where: { status: "PENDING" } }),
      prisma.order.findMany({
        take: 5,
        orderBy: { createdAt: "desc" },
        include: { buyer: { select: { name: true } } }
      }),
      getCurrencyCode()
    ]);

  return (
    <DashboardShell title="Manager dashboard" links={MANAGER_LINKS} activeHref="/dashboard/manager" variant="seller">
      <div className="manager-heading">
        <div>
          <p className="manager-eyebrow">Operations center</p>
          <h1>Manager overview</h1>
        </div>
      </div>

      <div className="manager-stats">
        <ManagerStat label="Active listings" value={String(activeListings)} />
        <ManagerStat label="Registered users" value={String(userCount)} />
        <ManagerStat label="Pending verifications" value={String(pendingVerifications)} />
        <ManagerStat label="Open disputes" value={String(disputedOrders)} />
      </div>

      <div className="manager-grid">
        <section className="manager-table-card">
          <div className="manager-section-heading">
            <div>
              <p className="manager-kicker">Operations</p>
              <h2>Recent orders</h2>
            </div>
            <a href="/dashboard/admin/orders" className="manager-link">View all</a>
          </div>
          <div className="manager-table-wrap">
            <table className="manager-table">
              <thead><tr><th>Order</th><th>Customer</th><th>Amount</th><th>Status</th></tr></thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.id}>
                    <td><strong>#{order.id.slice(-6).toUpperCase()}</strong></td>
                    <td>{order.buyer.name}</td>
                    <td>{formatMoney(order.totalKobo, currencyCode)}</td>
                    <td><span className="manager-status">{order.status.replace(/_/g, " ")}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="manager-attention-card">
          <div className="manager-section-heading">
            <div><p className="manager-kicker">Needs attention</p><h2>Review queue</h2></div>
          </div>
          <div className="manager-attention-list">
            <a href="/dashboard/admin/reports" className="manager-attention-item">
              <span className="manager-attention-icon blue">R</span>
              <div><strong>Reports</strong><small>Pending review</small></div><b>{pendingReports}</b>
            </a>
            <a href="/dashboard/admin/verifications" className="manager-attention-item">
              <span className="manager-attention-icon gold">V</span>
              <div><strong>Verifications</strong><small>Identity requests</small></div><b>{pendingVerifications}</b>
            </a>
            <a href="/dashboard/admin/disputes" className="manager-attention-item">
              <span className="manager-attention-icon red">D</span>
              <div><strong>Disputes</strong><small>Open cases</small></div><b>{disputedOrders}</b>
            </a>
          </div>
        </section>
      </div>
    </DashboardShell>
  );
}

function ManagerStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="manager-stat-card">
      <div className="manager-stat-accent gold" />
      <div className="manager-stat-top"><p>{label}</p><span>•••</span></div>
      <strong>{value}</strong>
      <small>Marketplace operations</small>
    </div>
  );
}
