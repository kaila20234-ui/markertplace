import { getOperationsShell, requireOperationsManager } from "@/lib/admin-guard";
import { prisma } from "@/lib/prisma";
import DashboardShell from "@/components/DashboardShell";
import BulkUserList from "@/components/BulkUserList";

export default async function AdminUsersPage() {
  const shell = getOperationsShell(await requireOperationsManager());

  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    select: { id: true, name: true, email: true, isVerified: true, isSuspended: true, createdAt: true }
  });

  return (
    <DashboardShell {...shell} activeHref="/dashboard/admin/users">
      <h1 className="font-display text-xl text-ink-900 mb-6">Users ({users.length})</h1>
      <BulkUserList users={users.map((u) => ({ ...u, createdAt: u.createdAt.toISOString() }))} />
    </DashboardShell>
  );
}
