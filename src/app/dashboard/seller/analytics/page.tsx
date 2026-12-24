import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import DashboardShell from "@/components/DashboardShell";
import { SELLER_LINKS } from "@/lib/seller-links";
import { getStorefrontFeatures } from "@/lib/storefront-tier";

export default async function AnalyticsPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/sign-in");
  const userId = (session.user as any).id as string;

  const subscription = await prisma.subscription.findFirst({
    where: { userId, status: "ACTIVE" },
    include: { plan: true },
    orderBy: { startedAt: "desc" }
  });
  const enabled = getStorefrontFeatures(subscription?.plan.name).analytics;

  if (!enabled) {
    return (
      <DashboardShell title="Seller dashboard" links={SELLER_LINKS} activeHref="/dashboard/seller/analytics">
        <div className="card p-8 text-center max-w-md mx-auto">
          <p className="badge-brass mb-3 w-fit mx-auto">Requires Premium</p>
          <h1 className="font-display text-lg text-ink-900 mb-2">Storefront analytics</h1>
          <p className="text-sm text-ink-500 mb-4">
            See daily visits, follower growth, and your best-performing product.
          </p>
          <a href="/dashboard/seller/subscription" className="btn-accent">
            Upgrade to Premium
          </a>
        </div>
      </DashboardShell>
    );
  }

  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const [views, followerCount, topListing] = await Promise.all([
    prisma.storefrontView.findMany({
      where: { sellerId: userId, viewedAt: { gte: thirtyDaysAgo } },
      select: { viewedAt: true }
    }),
    prisma.storeFollow.count({ where: { sellerId: userId } }),
    prisma.listing.findFirst({
      where: { sellerId: userId },
      orderBy: { viewCount: "desc" },
      select: { title: true, viewCount: true }
    })
  ]);

  const viewsByDay = new Map<string, number>();
  for (const v of views) {
    const day = v.viewedAt.toISOString().slice(0, 10);
    viewsByDay.set(day, (viewsByDay.get(day) ?? 0) + 1);
  }
  const sortedDays = Array.from(viewsByDay.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  const maxDayCount = Math.max(1, ...sortedDays.map(([, c]) => c));

  return (
    <DashboardShell title="Seller dashboard" links={SELLER_LINKS} activeHref="/dashboard/seller/analytics">
      <h1 className="font-display text-xl text-ink-900 mb-6">Storefront analytics</h1>

      <div className="grid sm:grid-cols-3 gap-4 mb-8">
        <div className="card p-4">
          <p className="text-xs text-ink-400">Views (last 30 days)</p>
          <p className="font-display text-xl text-ink-900 mt-1">{views.length}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-ink-400">Followers</p>
          <p className="font-display text-xl text-ink-900 mt-1">{followerCount}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-ink-400">Top product</p>
          <p className="text-sm text-ink-900 mt-1 truncate">{topListing?.title ?? "—"}</p>
          <p className="text-xs text-ink-400">{topListing?.viewCount ?? 0} views</p>
        </div>
      </div>

      <div className="card p-5">
        <h2 className="font-display text-base text-ink-900 mb-4">Daily views</h2>
        {sortedDays.length === 0 ? (
          <p className="text-sm text-ink-400">No visits yet in the last 30 days.</p>
        ) : (
          <div className="flex items-end gap-1 h-32">
            {sortedDays.map(([day, count]) => (
              <div key={day} className="flex-1 flex flex-col items-center justify-end h-full" title={`${day}: ${count}`}>
                <div
                  className="w-full bg-brass-400 rounded-t"
                  style={{ height: `${Math.max(4, (count / maxDayCount) * 100)}%` }}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
