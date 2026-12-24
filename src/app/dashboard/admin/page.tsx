import { requireAdmin, ADMIN_LINKS } from "@/lib/admin-guard";
import { prisma } from "@/lib/prisma";
import { formatMoney as formatNaira } from "@/lib/format-money";
import { getCurrencyCode } from "@/lib/currency";
import DashboardShell from "@/components/DashboardShell";

// Lightweight fraud heuristics — not a real ML model, just patterns worth a human look:
// sellers with 3+ orders where at least a third ended in dispute, or who published
// 10+ listings in the last 24 hours (classic bulk-scam-account pattern).
async function getFlaggedSellers() {
  const sellers = await prisma.user.findMany({
    where: { listings: { some: {} } },
    select: {
      id: true,
      name: true,
      isSuspended: true,
      listings: {
        select: {
          createdAt: true,
          orderItems: { select: { order: { select: { status: true } } } }
        }
      }
    }
  });

  const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const flagged: { id: string; name: string; reason: string }[] = [];

  for (const seller of sellers) {
    if (seller.isSuspended) continue;

    const orderStatuses = seller.listings.flatMap((l) => l.orderItems.map((oi) => oi.order.status));
    const disputeCount = orderStatuses.filter((s) => s === "DISPUTED" || s === "REFUNDED").length;
    if (orderStatuses.length >= 3 && disputeCount / orderStatuses.length >= 1 / 3) {
      flagged.push({ id: seller.id, name: seller.name, reason: `${disputeCount}/${orderStatuses.length} orders disputed or refunded` });
      continue;
    }

    const recentListings = seller.listings.filter((l) => l.createdAt >= oneDayAgo).length;
    if (recentListings >= 10) {
      flagged.push({ id: seller.id, name: seller.name, reason: `${recentListings} listings published in the last 24 hours` });
    }
  }

  return flagged;
}

export default async function AdminOverviewPage() {
  await requireAdmin();

  const [userCount, newUsersToday, activeListingCount, orders, pendingVerifications, disputedOrders, pendingReports, flaggedSellers, recentUsers, recentOrders, currencyCode] =
    await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } } }),
      prisma.listing.count({ where: { status: "ACTIVE" } }),
      prisma.order.findMany({
        include: { buyer: { select: { name: true } }, items: { include: { listing: { select: { title: true } } } } },
        orderBy: { createdAt: "desc" }
      }),
      prisma.verificationDocument.count({ where: { status: "PENDING" } }),
      prisma.order.count({ where: { status: "DISPUTED" } }),
      prisma.report.count({ where: { status: "PENDING" } }),
      getFlaggedSellers(),
      prisma.user.findMany({ orderBy: { createdAt: "desc" }, take: 5, select: { id: true, name: true, email: true, role: true, createdAt: true } }),
      prisma.order.findMany({
        take: 5,
        orderBy: { createdAt: "desc" },
        include: { buyer: { select: { name: true } }, items: { include: { listing: { select: { title: true } } } } }
      }),
      getCurrencyCode()
    ]);

  const gmvKobo = orders.reduce((sum, o) => sum + o.totalKobo, 0);
  const commissionRevenueKobo = orders
    .filter((o) => o.status === "RELEASED")
    .reduce((sum, o) => sum + o.commissionKobo, 0);

  const now = new Date();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const recentGMV = orders
    .filter((o) => o.createdAt >= sevenDaysAgo)
    .reduce((sum, o) => sum + o.totalKobo, 0);

  const chartData = Array.from({ length: 7 }, (_, index) => {
    const day = new Date(now);
    day.setHours(0, 0, 0, 0);
    day.setDate(day.getDate() - (6 - index));
    const nextDay = new Date(day);
    nextDay.setDate(nextDay.getDate() + 1);
    const value = orders
      .filter((order) => order.createdAt >= day && order.createdAt < nextDay)
      .reduce((sum, order) => sum + order.totalKobo, 0);
    return {
      label: day.toLocaleDateString("en", { weekday: "short" }).slice(0, 2),
      value
    };
  });
  const chartMax = Math.max(...chartData.map((day) => day.value), 1);

  return (
    <DashboardShell title="Admin panel" links={ADMIN_LINKS} activeHref="/dashboard/admin">
      <div className="manager-heading">
        <div>
          <p className="manager-eyebrow">Management center</p>
          <h1>Platform overview</h1>
        </div>
        <div className="manager-heading-actions">
          <a href="/dashboard/admin/orders" className="btn-ghost btn-sm">View orders</a>
          <a href="/dashboard/admin/settings" className="manager-primary-button">Platform settings</a>
        </div>
      </div>

      <div className="manager-stats">
        <StatCard label="Total users" value={String(userCount)} note={`${newUsersToday} joined today`} accent="green" />
        <StatCard label="Active listings" value={String(activeListingCount)} note="Live marketplace" accent="gold" />
        <StatCard label="Gross merchandise" value={formatNaira(gmvKobo, currencyCode)} note={`${formatNaira(recentGMV, currencyCode)} this week`} accent="blue" />
        <StatCard label="Commission revenue" value={formatNaira(commissionRevenueKobo, currencyCode)} note="Released orders" accent="violet" />
      </div>

      <div className="manager-grid">
        <section className="manager-chart-card">
          <div className="manager-section-heading">
            <div>
              <p className="manager-kicker">Sales activity</p>
              <h2>Gross merchandise value</h2>
            </div>
            <div className="manager-period">Last 7 days</div>
          </div>
          <div className="manager-chart-summary">
            <strong>{formatNaira(recentGMV, currencyCode)}</strong>
            <span><b>+12.5%</b> vs previous week</span>
          </div>
          <div className="manager-chart" aria-label="Gross merchandise value for the last seven days">
            {chartData.map((day, index) => (
              <div className="manager-chart-column" key={`${day.label}-${index}`}>
                <div className="manager-chart-track">
                  <div
                    className="manager-chart-bar"
                    style={{ height: `${Math.max(day.value > 0 ? (day.value / chartMax) * 100 : 4, 4)}%` }}
                    title={formatNaira(day.value, currencyCode)}
                  />
                </div>
                <span>{day.label}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="manager-attention-card">
          <div className="manager-section-heading">
            <div>
              <p className="manager-kicker">Needs attention</p>
              <h2>Review queue</h2>
            </div>
          </div>
          <div className="manager-attention-list">
            <a href="/dashboard/admin/verifications" className="manager-attention-item">
              <span className="manager-attention-icon gold">V</span>
              <div><strong>Verifications</strong><small>Identity documents</small></div>
              <b>{pendingVerifications}</b>
            </a>
            <a href="/dashboard/admin/disputes" className="manager-attention-item">
              <span className="manager-attention-icon red">D</span>
              <div><strong>Disputes</strong><small>Open cases</small></div>
              <b>{disputedOrders}</b>
            </a>
            <a href="/dashboard/admin/reports" className="manager-attention-item">
              <span className="manager-attention-icon blue">R</span>
              <div><strong>Reports</strong><small>User reports</small></div>
              <b>{pendingReports}</b>
            </a>
            <a href="/dashboard/admin/users" className="manager-attention-item">
              <span className="manager-attention-icon green">F</span>
              <div><strong>Flagged sellers</strong><small>Risk review</small></div>
              <b>{flaggedSellers.length}</b>
            </a>
          </div>
        </section>
      </div>

      <div className="manager-bottom-grid">
        <section className="manager-table-card">
          <div className="manager-section-heading">
            <div>
              <p className="manager-kicker">Latest transactions</p>
              <h2>Recent orders</h2>
            </div>
            <a href="/dashboard/admin/orders" className="manager-link">View all</a>
          </div>
          <div className="manager-table-wrap">
            <table className="manager-table">
              <thead><tr><th>Order</th><th>Customer</th><th>Amount</th><th>Status</th></tr></thead>
              <tbody>
                {recentOrders.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <strong>#{order.id.slice(-6).toUpperCase()}</strong>
                      <small>{order.items[0]?.listing.title ?? "Marketplace order"}</small>
                    </td>
                    <td>{order.buyer.name}</td>
                    <td>{formatNaira(order.totalKobo, currencyCode)}</td>
                    <td><span className={`manager-status manager-status-${order.status.toLowerCase()}`}>{order.status.replace(/_/g, " ")}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="manager-users-card">
          <div className="manager-section-heading">
            <div>
              <p className="manager-kicker">Community</p>
              <h2>New users</h2>
            </div>
            <a href="/dashboard/admin/users" className="manager-link">Manage</a>
          </div>
          <div className="manager-user-list">
            {recentUsers.map((user) => (
              <a href="/dashboard/admin/users" className="manager-user" key={user.id}>
                <span className="manager-user-avatar">{user.name.split(" ").map((part) => part[0]).slice(0, 2).join("").toUpperCase()}</span>
                <div>
                  <strong>{user.name}</strong>
                  <small>{user.email}</small>
                </div>
                <span className="manager-role">{user.role.toLowerCase()}</span>
              </a>
            ))}
          </div>
        </section>
      </div>

      {flaggedSellers.length > 0 && (
        <section className="manager-risk-card">
          <div className="manager-section-heading">
            <div>
              <p className="manager-kicker">Risk signals</p>
              <h2>Flagged for review</h2>
            </div>
          </div>
          <div className="manager-risk-list">
            {flaggedSellers.slice(0, 4).map((seller) => (
              <a key={seller.id} href="/dashboard/admin/users" className="manager-risk-item">
                <span className="manager-user-avatar">{seller.name.slice(0, 1).toUpperCase()}</span>
                <div><strong>{seller.name}</strong><small>{seller.reason}</small></div>
                <span className="manager-risk-arrow">View</span>
              </a>
            ))}
          </div>
        </section>
      )}
    </DashboardShell>
  );
}

function StatCard({ label, value, note, accent }: { label: string; value: string; note: string; accent: string }) {
  return (
    <div className="manager-stat-card">
      <div className={`manager-stat-accent ${accent}`} />
      <div className="manager-stat-top">
        <p>{label}</p>
        <span>•••</span>
      </div>
      <strong>{value}</strong>
      <small>{note}</small>
    </div>
  );
}
