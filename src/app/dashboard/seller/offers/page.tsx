import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import DashboardShell from "@/components/DashboardShell";
import { SELLER_LINKS } from "@/lib/seller-links";
import { getCurrencyCode } from "@/lib/currency";
import SellerOfferCard from "@/components/SellerOfferCard";

export default async function SellerOffersPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/sign-in");
  const userId = (session.user as any).id as string;

  const [offers, currencyCode] = await Promise.all([
    prisma.offer.findMany({
      where: { sellerId: userId },
      include: {
        listing: { select: { title: true, priceKobo: true, images: { take: 1, orderBy: { position: "asc" } } } },
        buyer: { select: { name: true } }
      },
      orderBy: { createdAt: "desc" }
    }),
    getCurrencyCode()
  ]);

  return (
    <DashboardShell title="Seller dashboard" links={SELLER_LINKS} activeHref="/dashboard/seller/offers">
      <h1 className="font-display text-xl text-ink-900 mb-6">Offers received</h1>
      <div className="space-y-2.5">
        {offers.map((offer) => (
          <SellerOfferCard
            key={offer.id}
            offer={{
              id: offer.id,
              status: offer.status,
              offerAmountKobo: offer.offerAmountKobo,
              counterAmountKobo: offer.counterAmountKobo,
              buyerName: offer.buyer.name,
              listingTitle: offer.listing.title,
              listingPriceKobo: offer.listing.priceKobo,
              listingImageUrl: offer.listing.images[0]?.url
            }}
            currencyCode={currencyCode}
          />
        ))}
        {offers.length === 0 && (
          <p className="text-sm text-ink-400 py-16 text-center">No offers received yet.</p>
        )}
      </div>
    </DashboardShell>
  );
}
