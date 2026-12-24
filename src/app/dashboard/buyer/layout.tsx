import { requirePageRole } from "@/lib/account-access";

export default async function BuyerDashboardLayout({ children }: { children: React.ReactNode }) {
  await requirePageRole("BUYER");
  return children;
}
