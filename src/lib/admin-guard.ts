import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { MANAGER_LINKS } from "@/lib/manager-guard";

export async function requireAdmin() {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/admin/sign-in");
  if (!(session.user as any).isAdmin) redirect("/");
  return session;
}

export async function requireOperationsManager() {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/manager/sign-in");
  const user = session.user as any;
  if (!user.isAdmin && user.role !== "MANAGER") redirect("/");
  return session;
}

export function getOperationsShell(session: Awaited<ReturnType<typeof requireOperationsManager>>) {
  const isManager = (session.user as any).role === "MANAGER";
  return {
    title: isManager ? "Manager dashboard" : "Admin panel",
    links: isManager ? MANAGER_LINKS : ADMIN_LINKS
  };
}

export const ADMIN_LINKS = [
  { href: "/dashboard/admin", label: "Overview" },
  { href: "/dashboard/admin/orders", label: "Orders" },
  { href: "/dashboard/admin/users", label: "Users" },
  { href: "/dashboard/admin/listings", label: "Listings" },
  { href: "/dashboard/admin/categories", label: "Categories" },
  { href: "/dashboard/admin/reports", label: "Reports" },
  { href: "/dashboard/admin/verifications", label: "Verifications" },
  { href: "/dashboard/admin/disputes", label: "Disputes" },
  { href: "/dashboard/admin/payouts", label: "Stuck payouts" },
  { href: "/dashboard/admin/pickup-points", label: "Pickup points" },
  { href: "/dashboard/admin/flash-sales", label: "Flash sales" },
  { href: "/dashboard/admin/settings", label: "Settings" }
];
