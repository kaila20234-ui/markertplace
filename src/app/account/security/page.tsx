import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import TwoFactorSetup from "@/components/TwoFactorSetup";
import BuyerProfileShell from "@/components/BuyerProfileShell";

export default async function AccountSecurityPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/sign-in");
  const userId = (session.user as any).id as string;

  const user = await prisma.user.findUnique({ where: { id: userId }, select: { twoFactorEnabled: true } });

  return (
    <BuyerProfileShell activeHref="/account/security">
      <div className="max-w-md mx-auto">
        <h1 className="font-display text-xl text-ink-900 mb-1">Account security</h1>
        <p className="text-sm text-ink-500 mb-6">
          Add two-factor authentication for extra protection on your account.
        </p>
        <TwoFactorSetup initiallyEnabled={user?.twoFactorEnabled ?? false} />
      </div>
    </BuyerProfileShell>
  );
}
