import { getOperationsShell, requireOperationsManager } from "@/lib/admin-guard";
import { prisma } from "@/lib/prisma";
import { getPlatformSettings } from "@/lib/settings";
import DashboardShell from "@/components/DashboardShell";
import CommissionRateForm from "@/components/CommissionRateForm";
import CurrencySettingsForm from "@/components/CurrencySettingsForm";
import PlanEditForm from "@/components/PlanEditForm";

export default async function AdminSettingsPage() {
  const shell = getOperationsShell(await requireOperationsManager());

  const [settings, plans] = await Promise.all([
    getPlatformSettings(),
    prisma.plan.findMany({ orderBy: { priceMonthly: "asc" } })
  ]);

  return (
    <DashboardShell {...shell} activeHref="/dashboard/admin/settings">
      <h1 className="font-display text-xl text-ink-900 mb-1">Platform settings</h1>
      <p className="text-sm text-ink-500 mb-6">
        Changes here take effect immediately for every future order and upgrade.
      </p>

      <div className="grid sm:grid-cols-2 gap-4 max-w-xl mb-8">
        <div className="card p-5">
          <h2 className="font-display text-base text-ink-900 mb-3">Commission rate</h2>
          <CommissionRateForm currentRate={settings.commissionRate} />
        </div>
        <div className="card p-5">
          <h2 className="font-display text-base text-ink-900 mb-3">Currency</h2>
          <CurrencySettingsForm currentCode={settings.currencyCode} />
        </div>
      </div>

      <h2 className="font-display text-base text-ink-900 mb-3">Subscription plans</h2>
      <div className="grid sm:grid-cols-2 gap-4">
        {plans.map((plan) => (
          <div key={plan.id} className="card p-4">
            <PlanEditForm plan={plan} currencyCode={settings.currencyCode} />
          </div>
        ))}
      </div>
    </DashboardShell>
  );
}
