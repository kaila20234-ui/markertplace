import { redirect } from "next/navigation";
import Link from "next/link";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatMoney as formatNaira } from "@/lib/format-money";
import { getCurrencyCode } from "@/lib/currency";
import BuyerProfileShell from "@/components/BuyerProfileShell";

export default async function OrdersPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/sign-in");
  const buyerId = (session.user as any).id as string;

  const [orders, currencyCode] = await Promise.all([
    prisma.order.findMany({
      where: { buyerId },
      include: { items: { include: { listing: { select: { title: true } } } } },
      orderBy: { createdAt: "desc" }
    }),
    getCurrencyCode()
  ]);

  return (
    <BuyerProfileShell activeHref="/orders">
      <div className="max-w-2xl mx-auto">
        <h1 className="font-display text-xl text-ink-900 mb-6">Your orders</h1>
        <div className="space-y-2.5">
          {orders.map((order) => (
            <Link key={order.id} href={`/orders/${order.id}`} className="card p-4 flex items-center justify-between hover:border-brass-300 transition-colors block">
              <div>
                <p className="text-sm text-ink-800">
                  {order.items.map((i) => i.listing.title).join(", ")}
                </p>
                <p className="text-xs text-ink-400 mt-0.5">{order.createdAt.toLocaleDateString()}</p>
              </div>
              <div className="text-right">
                <p className="text-sm font-medium text-ink-900">{formatNaira(order.totalKobo, currencyCode)}</p>
                <span className="badge-status-active">{order.status.replace(/_/g, " ").toLowerCase()}</span>
              </div>
            </Link>
          ))}
          {orders.length === 0 && (
            <p className="text-sm text-ink-400 py-16 text-center">
              No orders yet. <Link href="/" className="underline text-ink-700">Start browsing</Link>.
            </p>
          )}
        </div>
      </div>
    </BuyerProfileShell>
  );
}
