import { getOperationsShell, requireOperationsManager } from "@/lib/admin-guard";
import { prisma } from "@/lib/prisma";
import DashboardShell from "@/components/DashboardShell";
import PickupPointManager from "@/components/PickupPointManager";

export default async function AdminPickupPointsPage() {
  const shell = getOperationsShell(await requireOperationsManager());

  const points = await prisma.pickupPoint.findMany({ orderBy: { name: "asc" } });

  return (
    <DashboardShell {...shell} activeHref="/dashboard/admin/pickup-points">
      <h1 className="font-display text-xl text-ink-900 mb-1">Pickup points</h1>
      <p className="text-sm text-ink-500 mb-6 max-w-md">
        Partner locations buyers can choose instead of home delivery.
      </p>
      <PickupPointManager initialPoints={points} />
    </DashboardShell>
  );
}
