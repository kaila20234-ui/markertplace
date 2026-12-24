import { getOperationsShell, requireOperationsManager } from "@/lib/admin-guard";
import { prisma } from "@/lib/prisma";
import DashboardShell from "@/components/DashboardShell";
import ReportReviewButtons from "@/components/ReportReviewButtons";

export default async function AdminReportsPage() {
  const shell = getOperationsShell(await requireOperationsManager());

  const reports = await prisma.report.findMany({
    where: { status: "PENDING" },
    include: {
      reporter: { select: { name: true } },
      targetListing: { select: { title: true, slug: true } },
      targetUser: { select: { name: true, id: true } }
    },
    orderBy: { createdAt: "asc" }
  });

  return (
    <DashboardShell {...shell} activeHref="/dashboard/admin/reports">
      <h1 className="font-display text-xl text-ink-900 mb-6">Reports ({reports.length})</h1>

      <div className="space-y-3">
        {reports.map((report) => (
          <div key={report.id} className="card p-4">
            <div className="flex items-center justify-between mb-1">
              <p className="text-sm text-ink-800">
                {report.targetListing ? `Listing: ${report.targetListing.title}` : `Seller: ${report.targetUser?.name}`}
              </p>
              <span className="badge-status-pending">{report.reason}</span>
            </div>
            <p className="text-xs text-ink-400 mb-1">
              {report.isAutomated ? "Automatically flagged" : `Reported by ${report.reporter?.name ?? "a user"}`}
            </p>
            {report.details && <p className="text-xs text-ink-600 bg-ink-50 rounded-lg p-2.5 my-2">{report.details}</p>}
            <ReportReviewButtons reportId={report.id} />
          </div>
        ))}
        {reports.length === 0 && <p className="text-sm text-ink-400 py-10 text-center">No pending reports.</p>}
      </div>
    </DashboardShell>
  );
}
