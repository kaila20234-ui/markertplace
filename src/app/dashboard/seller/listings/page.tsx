import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import Link from "next/link";
import Image from "next/image";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatMoney as formatNaira } from "@/lib/format-money";
import { getCurrencyCode } from "@/lib/currency";
import DashboardShell from "@/components/DashboardShell";
import RemoveListingButton from "@/components/RemoveListingButton";
import RenewListingButton from "@/components/RenewListingButton";
import { SELLER_LINKS } from "@/lib/seller-links";

function daysUntil(date: Date | null) {
  if (!date) return null;
  return Math.ceil((date.getTime() - Date.now()) / (24 * 60 * 60 * 1000));
}

export default async function SellerListingsPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/sign-in");
  const userId = (session.user as any).id as string;

  const [listings, subscription, user, currencyCode] = await Promise.all([
    prisma.listing.findMany({
      where: { sellerId: userId, status: { not: "REMOVED" } },
      orderBy: { createdAt: "desc" },
      include: { images: { take: 1, orderBy: { position: "asc" } } }
    }),
    prisma.subscription.findFirst({
      where: { userId, status: "ACTIVE" },
      include: { plan: true },
      orderBy: { startedAt: "desc" }
    }),
    prisma.user.findUnique({ where: { id: userId }, select: { bonusListingSlots: true } }),
    getCurrencyCode()
  ]);

  const maxListings = (subscription?.plan.maxListings ?? 5) + (user?.bonusListingSlots ?? 0);
  const activeCount = listings.filter((l) => l.status === "ACTIVE").length;

  return (
    <DashboardShell title="Seller dashboard" links={SELLER_LINKS} activeHref="/dashboard/seller/listings">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-display text-xl text-ink-900">Your listings</h1>
          <p className="text-xs text-ink-400 mt-1">
            {activeCount} of {maxListings} active listings used on your {subscription?.plan.name ?? "Free"} plan
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/dashboard/seller/listings/bulk" className="btn-ghost">
            Bulk upload
          </Link>
          <Link href="/dashboard/seller/listings/new" className="btn-accent">
            + New listing
          </Link>
        </div>
      </div>

      <div className="space-y-2.5">
        {listings.map((listing) => (
          <div key={listing.id} className="card p-3 flex items-center gap-3">
            <div className="h-14 w-14 bg-ink-50 rounded-lg relative overflow-hidden shrink-0">
              {listing.images[0] && (
                <Image src={listing.images[0].url} alt={listing.title} fill className="object-cover" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm text-ink-800 truncate">{listing.title}</p>
              <p className="text-sm text-ink-900 font-medium mt-0.5">{formatNaira(listing.priceKobo, currencyCode)}</p>
            </div>
            <span
              className={
                listing.status === "ACTIVE"
                  ? "badge-status-active"
                  : listing.status === "SOLD_OUT"
                    ? "badge-status-pending"
                    : "badge-status-danger"
              }
            >
              {listing.status.replace("_", " ").toLowerCase()}
            </span>
            {listing.status === "ACTIVE" && daysUntil(listing.expiresAt) !== null && daysUntil(listing.expiresAt)! <= 7 && (
              <span className="text-xs text-brass-600">Expires in {daysUntil(listing.expiresAt)}d</span>
            )}
            {listing.status === "EXPIRED" && <RenewListingButton listingId={listing.id} />}
            <span className="text-xs text-ink-400 w-16 text-right">{listing.viewCount} views</span>
            <Link href={`/dashboard/seller/listings/${listing.id}/edit`} className="text-xs text-ink-500 hover:text-ink-800">
              Edit
            </Link>
            <RemoveListingButton listingId={listing.id} />
          </div>
        ))}
        {listings.length === 0 && (
          <p className="text-sm text-ink-400 py-10 text-center">
            You haven't listed anything yet.{" "}
            <Link href="/dashboard/seller/listings/new" className="underline text-ink-700">
              Create your first listing
            </Link>
            .
          </p>
        )}
      </div>
    </DashboardShell>
  );
}
