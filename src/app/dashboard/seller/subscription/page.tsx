import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatMoney as formatNaira } from "@/lib/format-money";
import { getCurrencyCode } from "@/lib/currency";
import DashboardShell from "@/components/DashboardShell";
import UpgradePlanButton from "@/components/UpgradePlanButton";
import CancelSubscriptionButton from "@/components/CancelSubscriptionButton";
import { SELLER_LINKS } from "@/lib/seller-links";

export default async function SubscriptionPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/sign-in");
  const userId = (session.user as any).id as string;

  const [plans, currentSubscription, currencyCode] = await Promise.all([
    prisma.plan.findMany({ orderBy: { priceMonthly: "asc" } }),
    prisma.subscription.findFirst({
      where: { userId, status: { in: ["ACTIVE", "PAST_DUE"] } },
      include: { plan: true },
      orderBy: { startedAt: "desc" }
    }),
    getCurrencyCode()
  ]);

  return (
    <DashboardShell title="Seller dashboard" links={SELLER_LINKS} activeHref="/dashboard/seller/subscription">
      <h1 className="font-display text-xl text-ink-900 mb-1">Subscription</h1>
      <p className="text-sm text-ink-500 mb-1">
        Current plan: <span className="text-ink-800 font-medium">{currentSubscription?.plan.name ?? "Free"}</span>
        {currentSubscription && (
          <>
            {" "}
            ·{" "}
            {currentSubscription.status === "PAST_DUE"
              ? "payment failed, please update your card"
              : currentSubscription.cancelAtPeriodEnd
                ? `active until ${currentSubscription.currentPeriodEnd.toLocaleDateString()}, then moves to Free`
                : `renews ${currentSubscription.currentPeriodEnd.toLocaleDateString()}`}
          </>
        )}
      </p>

      {currentSubscription && currentSubscription.plan.priceMonthly > 0 && !currentSubscription.cancelAtPeriodEnd && (
        <div className="mb-6">
          <CancelSubscriptionButton />
        </div>
      )}

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
        {plans.map((plan) => {
          const isCurrent = currentSubscription?.plan.id === plan.id;
          return (
            <div key={plan.id} className={`card p-5 ${isCurrent ? "border-brass-300 ring-1 ring-brass-200" : ""}`}>
              <h2 className="font-display text-base text-ink-900">{plan.name}</h2>
              <p className="font-display text-xl text-ink-900 mt-1.5">
                {plan.priceMonthly === 0 ? "Free" : formatNaira(plan.priceMonthly, currencyCode)}
                {plan.priceMonthly > 0 && <span className="text-xs text-ink-400 font-body"> /mo</span>}
              </p>
              <p className="text-xs text-ink-500 mt-2">{plan.maxListings} listings</p>
              {isCurrent ? (
                <span className="badge-status-active mt-4 w-fit">Current plan</span>
              ) : (
                <UpgradePlanButton planId={plan.id} />
              )}
            </div>
          );
        })}
      </div>
    </DashboardShell>
  );
}
