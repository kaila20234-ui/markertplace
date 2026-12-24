import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import DashboardShell from "@/components/DashboardShell";
import { SELLER_LINKS } from "@/lib/seller-links";
import StorefrontEditor from "@/components/StorefrontEditor";
import StorefrontQrCode from "@/components/StorefrontQrCode";

export default async function StorefrontSettingsPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/sign-in");

  return (
    <DashboardShell title="Seller dashboard" links={SELLER_LINKS} activeHref="/dashboard/seller/storefront">
      <h1 className="font-display text-xl text-ink-900 mb-1">Customize your storefront</h1>
      <p className="text-sm text-ink-500 mb-6 max-w-md">
        This is what buyers see when they click your name or store link. A stronger
        storefront earns more trust — and more sales.
      </p>
      <div className="max-w-xl mb-6">
        <StorefrontQrCode />
      </div>
      <StorefrontEditor />
    </DashboardShell>
  );
}
