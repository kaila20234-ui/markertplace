import { prisma } from "@/lib/prisma";
import { formatMoney as formatNaira } from "@/lib/format-money";
import { getCurrencyCode } from "@/lib/currency";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export default async function PricingPage() {
  const [plans, currencyCode, session] = await Promise.all([
    prisma.plan.findMany({ orderBy: { priceMonthly: "asc" } }),
    getCurrencyCode(),
    getServerSession(authOptions)
  ]);
  const isSeller = (session?.user as any)?.role === "SELLER";

  return (
    <div className="max-w-5xl mx-auto py-6">
      <div className="text-center max-w-lg mx-auto mb-12">
        <p className="text-brass-600 text-xs tracking-[0.2em] uppercase mb-2">Pricing</p>
        <h1 className="font-display text-3xl text-ink-900 mb-3">Sell more with the right plan</h1>
        <p className="text-sm text-ink-500 leading-relaxed">
          Start free, upgrade as your catalog grows. Every plan includes secure escrow
          payments and a public storefront — higher tiers add visibility and reach.
        </p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {plans.map((plan) => {
          const isPro = plan.name === "Pro";
          return (
            <div
              key={plan.id}
              className={`card p-6 flex flex-col ${isPro ? "border-brass-300 ring-1 ring-brass-200" : ""}`}
            >
              {isPro && <span className="badge-brass w-fit mb-3">Most popular</span>}
              <h2 className="font-display text-lg text-ink-900">{plan.name}</h2>
              <p className="font-display text-2xl text-ink-900 mt-2">
                {plan.priceMonthly === 0 ? "Free" : formatNaira(plan.priceMonthly, currencyCode)}
                {plan.priceMonthly > 0 && <span className="text-sm text-ink-400 font-body"> /month</span>}
              </p>

              <ul className="text-sm text-ink-600 mt-5 space-y-2.5 flex-1">
                <li>✓ Up to {plan.maxListings} active listings</li>
                <li>✓ Public storefront page</li>
                {plan.boostedSearch && <li>✓ Priority placement in search</li>}
                {plan.hasAnalytics && <li>✓ Seller analytics dashboard</li>}
                {plan.name === "Premium" && <li>✓ Homepage featured placement</li>}
              </ul>

              <a
                href={isSeller ? "/dashboard/seller/subscription" : "/seller-sign-up"}
                className={`mt-6 ${isPro ? "btn-accent" : "btn-ghost"} w-full`}
              >
                {isSeller ? (plan.priceMonthly === 0 ? "Start free" : "Choose plan") : "Create seller account"}
              </a>
            </div>
          );
        })}
      </div>

      <p className="text-center text-xs text-ink-400 mt-10">
        Plus a small commission on each completed sale — never a surprise fee.
      </p>
    </div>
  );
}
