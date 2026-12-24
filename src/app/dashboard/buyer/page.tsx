import Link from "next/link";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { requirePageRole } from "@/lib/account-access";
import { prisma } from "@/lib/prisma";
import BuyerProfileShell from "@/components/BuyerProfileShell";

export default async function BuyerOverviewPage() {
  await requirePageRole("BUYER");
  const session = await getServerSession(authOptions);
  const userId = (session!.user as any).id as string;
  const [orders, wishlistCount, offersCount] = await Promise.all([
    prisma.order.count({ where: { buyerId: userId } }),
    prisma.wishlistItem.count({ where: { userId } }),
    prisma.offer.count({ where: { buyerId: userId } })
  ]);

  return (
    <BuyerProfileShell activeHref="/dashboard/buyer">
      <div className="mb-7">
        <p className="text-xs uppercase tracking-[0.18em] text-ink-500 mb-2">Your shopping space</p>
        <h1 className="font-display text-2xl text-ink-900 mb-2">Welcome back{session?.user?.name ? `, ${session.user.name}` : ""}</h1>
        <p className="text-sm text-ink-500">Keep track of purchases, saved finds, and conversations with sellers.</p>
      </div>

      <div className="grid sm:grid-cols-3 gap-4 mb-8">
        <BuyerStatCard label="Your orders" value={orders} href="/orders" />
        <BuyerStatCard label="Saved items" value={wishlistCount} href="/wishlist" />
        <BuyerStatCard label="Offers made" value={offersCount} href="/offers" />
      </div>

      <section className="buyer-discovery card p-6 sm:p-8">
        <p className="text-xs uppercase tracking-[0.18em] text-ink-500 mb-2">Find your next favorite</p>
        <h2 className="font-display text-xl text-ink-900 mb-2">Browse the marketplace</h2>
        <p className="text-sm text-ink-500 mb-5 max-w-lg">
          Explore products from independent sellers, save the ones you love, and shop with escrow protection.
        </p>
        <Link href="/" className="btn-primary">Explore products</Link>
      </section>
    </BuyerProfileShell>
  );
}

function BuyerStatCard({ label, value, href }: { label: string; value: number; href: string }) {
  return (
    <Link href={href} className="buyer-stat card p-5 transition-transform hover:-translate-y-0.5">
      <p className="text-xs text-ink-500">{label}</p>
      <p className="font-display text-2xl text-ink-900 mt-1">{value}</p>
      <span className="text-xs text-ink-500 mt-3 inline-block">View →</span>
    </Link>
  );
}
