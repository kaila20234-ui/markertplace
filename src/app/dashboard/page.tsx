import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function DashboardRedirectPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/sign-in");

  const user = await prisma.user.findUnique({
    where: { id: (session.user as any).id as string },
    select: { role: true, isAdmin: true }
  });

  if (user?.isAdmin) redirect("/dashboard/admin");
  if (user?.role === "MANAGER") redirect("/dashboard/manager");
  if (user?.role === "SELLER") redirect("/dashboard/seller");
  if (user?.role === "BUYER") redirect("/dashboard/buyer");
  redirect("/sign-in");
}
