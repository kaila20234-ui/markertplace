import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function requireManager() {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/manager/sign-in");
  if ((session.user as any).role !== "MANAGER") redirect("/");
  return session;
}

export const MANAGER_LINKS = [
  { href: "/dashboard/manager", label: "Overview" },
  { href: "/dashboard/manager/admins", label: "Administrators" },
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
