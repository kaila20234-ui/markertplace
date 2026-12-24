import { redirect, notFound } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import EditListingForm from "@/components/EditListingForm";
import GroupBuySetup from "@/components/GroupBuySetup";

export default async function EditListingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/sign-in");
  const userId = (session.user as any).id as string;

  const [listing, categories, activeGroupBuy] = await Promise.all([
    prisma.listing.findUnique({ where: { id }, include: { images: { orderBy: { position: "asc" } } } }),
    prisma.category.findMany({ orderBy: { name: "asc" } }),
    prisma.groupBuy.findFirst({ where: { listingId: id, status: "OPEN" }, include: { participants: true } })
  ]);

  if (!listing) notFound();
  if (listing.sellerId !== userId) redirect("/dashboard/seller/listings");

  return (
    <div className="max-w-lg">
      <h1 className="font-display text-xl text-ink-900 mb-1">Edit listing</h1>
      <p className="text-sm text-ink-500 mb-6">Changes go live immediately.</p>
      <EditListingForm
        listingId={listing.id}
        categories={categories}
        initialValues={{
          title: listing.title,
          description: listing.description,
          price: String(listing.priceKobo / 100),
          quantity: String(listing.quantity),
          condition: listing.condition,
          location: listing.location,
          categoryId: listing.categoryId,
          imageUrls: listing.images.map((i) => i.url),
          videoUrl: listing.videoUrl,
          allowInstallments: listing.allowInstallments,
          depositPercent: listing.depositPercent
        }}
      />

      {!listing.isAuction && (
        <div className="mt-8">
          <h2 className="font-display text-base text-ink-900 mb-3">Group buy</h2>
          <GroupBuySetup
            listingId={listing.id}
            existing={
              activeGroupBuy
                ? {
                    targetQuantity: activeGroupBuy.targetQuantity,
                    discountPercent: activeGroupBuy.discountPercent,
                    currentQuantity: activeGroupBuy.participants.length,
                    expiresAt: activeGroupBuy.expiresAt.toISOString()
                  }
                : null
            }
          />
        </div>
      )}
    </div>
  );
}
