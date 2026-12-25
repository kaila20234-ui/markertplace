import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export type AccountRole = "BUYER" | "SELLER";

export function hasAccountRole(
  account: { role: string; isAdmin: boolean; isSuspended: boolean } | null,
  requiredRole: AccountRole
) {
  return Boolean(account && !account.isAdmin && !account.isSuspended && account.role === requiredRole);
}

export async function requirePageRole(role: AccountRole) {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/sign-in");

  const userId = (session.user as any).id as string;
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true, isAdmin: true, isSuspended: true }
  });

  if (hasAccountRole(user, role)) return;
  if (user?.isAdmin) redirect("/dashboard/admin");
  if (user?.role === "SELLER") redirect("/dashboard/seller");
  if (user?.role === "BUYER") redirect("/dashboard/buyer");
  redirect("/sign-in");
}

export async function requireApiRole(role: AccountRole) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  const userId = (session.user as any).id as string;
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true, isAdmin: true, isSuspended: true }
  });

  if (!hasAccountRole(user, role)) {
    return NextResponse.json({ error: `${role === "SELLER" ? "Seller" : "Buyer"} account required.` }, { status: 403 });
  }

  return { userId };
}
