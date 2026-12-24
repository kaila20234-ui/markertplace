import { requireManager } from "@/lib/manager-guard";
import { prisma } from "@/lib/prisma";
import DashboardShell from "@/components/DashboardShell";
import { MANAGER_LINKS } from "@/lib/manager-guard";
import CreateAdminForm from "@/components/CreateAdminForm";

export default async function ManagerAdminsPage() {
  await requireManager();

  const admins = await prisma.user.findMany({
    where: { isAdmin: true },
    orderBy: { createdAt: "desc" },
    select: { id: true, name: true, email: true, createdAt: true }
  });

  return (
    <DashboardShell title="Manager dashboard" links={MANAGER_LINKS} activeHref="/dashboard/manager/admins">
      <h1 className="font-display text-xl text-ink-900 mb-1">Administrators</h1>
      <p className="text-sm text-ink-500 mb-6">Create and review platform administrator accounts.</p>

      <CreateAdminForm />

      <section className="max-w-xl">
        <h2 className="font-display text-base text-ink-900 mb-3">Current administrators ({admins.length})</h2>
        <div className="space-y-2">
          {admins.map((admin) => (
            <div key={admin.id} className="card flex items-center justify-between gap-3 p-3.5">
              <div className="min-w-0">
                <p className="truncate text-sm text-ink-800">{admin.name}</p>
                <p className="truncate text-xs text-ink-400">{admin.email}</p>
              </div>
              <span className="badge-status-active">Admin</span>
            </div>
          ))}
        </div>
      </section>
    </DashboardShell>
  );
}
