import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import DashboardShell from "@/components/DashboardShell";
import VerificationForm from "@/components/VerificationForm";
import { SELLER_LINKS } from "@/lib/seller-links";

export default async function VerificationPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/sign-in");
  const userId = (session.user as any).id as string;

  const [user, existingDoc] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { isVerified: true } }),
    prisma.verificationDocument.findUnique({ where: { userId } })
  ]);

  return (
    <DashboardShell title="Seller dashboard" links={SELLER_LINKS} activeHref="/dashboard/seller/verification">
      <h1 className="font-display text-xl text-ink-900 mb-1">Get verified</h1>
      <p className="text-sm text-ink-500 mb-6 max-w-md">
        Verification is optional, but buyers trust verified sellers more — verified
        listings also rank slightly higher in search.
      </p>

      <div className="card p-5 max-w-md">
        {user?.isVerified ? (
          <p className="text-sm text-ink-700">✓ You're verified. Your badge is live across the platform.</p>
        ) : existingDoc?.status === "PENDING" ? (
          <p className="text-sm text-ink-500">
            Your {existingDoc.docType === "national_id" ? "ID" : "business registration"} is under review.
          </p>
        ) : existingDoc?.status === "REJECTED" ? (
          <div>
            <p className="text-sm text-red-600 mb-4">Your last submission was rejected. You can try again below.</p>
            <VerificationForm />
          </div>
        ) : (
          <VerificationForm />
        )}
      </div>
    </DashboardShell>
  );
}
