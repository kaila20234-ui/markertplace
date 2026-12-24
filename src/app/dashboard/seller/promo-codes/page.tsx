import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import DashboardShell from "@/components/DashboardShell";
import { SELLER_LINKS } from "@/lib/seller-links";
import { getStorefrontFeatures } from "@/lib/storefront-tier";
import PromoCodeManager from "@/components/PromoCodeManager";

export default async function PromoCodesPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/sign-in");
  const userId = (session.user as any).id as string;

  const [codes, subscription] = await Promise.all([
    prisma.promoCode.findMany({ where: { sellerId: userId }, orderBy: { createdAt: "desc" } }),
    prisma.subscription.findFirst({
      where: { userId, status: "ACTIVE" },
      include: { plan: true },
      orderBy: { startedAt: "desc" }
    })
  ]);

  const enabled = getStorefrontFeatures(subscription?.plan.name).promoCodes;

  return (
    <DashboardShell title="Seller dashboard" links={SELLER_LINKS} activeHref="/dashboard/seller/promo-codes">
      <h1 className="font-display text-xl text-ink-900 mb-1">Promo codes</h1>
      <p className="text-sm text-ink-500 mb-6 max-w-md">
        Give buyers a discount code that only works on your store.
      </p>
      <PromoCodeManager
        initialCodes={codes.map((c) => ({ ...c, expiresAt: c.expiresAt?.toISOString() ?? null }))}
        enabled={enabled}
      />
    </DashboardShell>
  );
}
