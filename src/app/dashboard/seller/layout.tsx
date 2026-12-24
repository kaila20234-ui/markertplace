import { requirePageRole } from "@/lib/account-access";

export default async function SellerDashboardLayout({ children }: { children: React.ReactNode }) {
  await requirePageRole("SELLER");
  return children;
}
