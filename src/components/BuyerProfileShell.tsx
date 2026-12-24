import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { BUYER_LINKS } from "@/lib/buyer-links";
import DashboardShell from "@/components/DashboardShell";

export default async function BuyerProfileShell({
  activeHref,
  children
}: {
  activeHref: string;
  children: React.ReactNode;
}) {
  const session = await getServerSession(authOptions);
  if ((session?.user as any)?.role !== "BUYER") return children;

  return (
    <DashboardShell title="Buyer dashboard" links={BUYER_LINKS} activeHref={activeHref} variant="buyer">
      {children}
    </DashboardShell>
  );
}
