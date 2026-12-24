import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatMoney as formatNaira } from "@/lib/format-money";
import { getCurrencyCode } from "@/lib/currency";
import DashboardShell from "@/components/DashboardShell";
import ReferralLinkCard from "@/components/ReferralLinkCard";
import { SELLER_LINKS } from "@/lib/seller-links";

export default async function SellerOverviewPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/sign-in");
  const userId = (session.user as any).id as string;

  const [activeListings, totalViews, orders, subscription, referralInfo, currencyCode] = await Promise.all([
    prisma.listing.count({ where: { sellerId: userId, status: "ACTIVE" } }),
    prisma.listing.aggregate({ where: { sellerId: userId }, _sum: { viewCount: true } }),
    prisma.order.findMany({
      where: { items: { some: { listing: { sellerId: userId } } } },
      include: { items: true }
    }),
    prisma.subscription.findFirst({
      where: { userId, status: "ACTIVE" },
      include: { plan: true },
      orderBy: { startedAt: "desc" }
    }),
    prisma.user.findUnique({
      where: { id: userId },
      select: { referralCode: true, bonusListingSlots: true, referrals: { select: { id: true } } }
    }),
    getCurrencyCode()
  ]);

  const revenueKobo = orders
    .filter((o) => o.status === "RELEASED")
    .reduce((sum, o) => sum + o.totalKobo - o.commissionKobo, 0);
  const pendingOrders = orders.filter((o) => o.status === "PAID_IN_ESCROW" || o.status === "SHIPPED").length;

  return (
    <DashboardShell title="Seller dashboard" links={SELLER_LINKS} activeHref="/dashboard/seller" variant="seller">
      <h1 className="font-display text-xl text-ink-900 mb-6">Overview</h1>

      <div className="grid sm:grid-cols-4 gap-4 mb-8">
        <StatCard label="Active listings" value={String(activeListings)} />
        <StatCard label="Total views" value={String(totalViews._sum.viewCount ?? 0)} />
        <StatCard label="Orders awaiting action" value={String(pendingOrders)} />
        <StatCard label="Revenue released" value={formatNaira(revenueKobo, currencyCode)} />
      </div>

      <div className="card p-5 mb-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-ink-500">Current plan</p>
            <p className="font-display text-lg text-ink-900 mt-0.5">{subscription?.plan.name ?? "Free"}</p>
          </div>
          <a href="/dashboard/seller/subscription" className="btn-ghost btn-sm">
            Manage plan
          </a>
        </div>
      </div>

      {referralInfo && (
        <ReferralLinkCard
          referralCode={referralInfo.referralCode}
          referralCount={referralInfo.referrals.length}
          bonusListingSlots={referralInfo.bonusListingSlots}
        />
      )}
    </DashboardShell>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="card p-4">
      <p className="text-xs text-ink-400">{label}</p>
      <p className="font-display text-xl text-ink-900 mt-1">{value}</p>
    </div>
  );
}
