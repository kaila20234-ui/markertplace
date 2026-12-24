import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getCurrencyCode } from "@/lib/currency";
import BuyerOfferCard from "@/components/BuyerOfferCard";
import { requirePageRole } from "@/lib/account-access";
import BuyerProfileShell from "@/components/BuyerProfileShell";

export default async function MyOffersPage() {
  await requirePageRole("BUYER");
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/sign-in");
  const userId = (session.user as any).id as string;

  const [offers, currencyCode] = await Promise.all([
    prisma.offer.findMany({
      where: { buyerId: userId },
      include: { listing: { select: { title: true, slug: true, priceKobo: true, images: { take: 1, orderBy: { position: "asc" } } } } },
      orderBy: { createdAt: "desc" }
    }),
    getCurrencyCode()
  ]);

  return (
    <BuyerProfileShell activeHref="/offers">
      <div className="max-w-2xl mx-auto">
        <h1 className="font-display text-xl text-ink-900 mb-6">Your offers</h1>
        <div className="space-y-3">
          {offers.map((offer) => (
            <BuyerOfferCard
              key={offer.id}
              offer={{
                id: offer.id,
                status: offer.status,
                offerAmountKobo: offer.offerAmountKobo,
                counterAmountKobo: offer.counterAmountKobo,
                expiresAt: offer.expiresAt.toISOString(),
                redeemedAt: offer.redeemedAt?.toISOString() ?? null,
                listingTitle: offer.listing.title,
                listingSlug: offer.listing.slug,
                listingImageUrl: offer.listing.images[0]?.url,
                listingPriceKobo: offer.listing.priceKobo
              }}
              currencyCode={currencyCode}
            />
          ))}
          {offers.length === 0 && (
            <p className="text-sm text-ink-400 py-16 text-center">
              You haven't made any offers yet — look for the "Make an offer" button on a listing.
            </p>
          )}
        </div>
      </div>
    </BuyerProfileShell>
  );
}
