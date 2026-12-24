import { getOperationsShell, requireOperationsManager } from "@/lib/admin-guard";
import { prisma } from "@/lib/prisma";
import DashboardShell from "@/components/DashboardShell";
import VerificationReviewButtons from "@/components/VerificationReviewButtons";

export default async function AdminVerificationsPage() {
  const shell = getOperationsShell(await requireOperationsManager());

  const pending = await prisma.verificationDocument.findMany({
    where: { status: "PENDING" },
    include: { user: { select: { id: true, name: true, email: true } } },
    orderBy: { submittedAt: "asc" }
  });

  return (
    <DashboardShell {...shell} activeHref="/dashboard/admin/verifications">
      <h1 className="font-display text-xl text-ink-900 mb-6">Verification requests ({pending.length})</h1>

      <div className="space-y-3">
        {pending.map((doc) => (
          <div key={doc.id} className="card p-4 flex items-center gap-4">
            <div className="flex-1">
              <p className="text-sm text-ink-800">{doc.user.name}</p>
              <p className="text-xs text-ink-400">{doc.user.email}</p>
              <p className="text-xs text-ink-500 mt-1">
                {doc.docType === "national_id" ? "National ID" : "Business registration (CAC)"} ·{" "}
                <a href={doc.fileUrl} target="_blank" rel="noreferrer" className="underline">
                  View document
                </a>
              </p>
            </div>
            <VerificationReviewButtons documentId={doc.id} />
          </div>
        ))}
        {pending.length === 0 && <p className="text-sm text-ink-400 py-10 text-center">No pending requests.</p>}
      </div>
    </DashboardShell>
  );
}
