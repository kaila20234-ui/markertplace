import { prisma } from "@/lib/prisma";

export async function getFrequentlyBoughtTogether(listingId: string, limit = 4) {
  // Find every order that included this listing, then count how often each OTHER
  // listing showed up in those same orders — pure co-occurrence, no ML involved.
  const ordersWithListing = await prisma.orderItem.findMany({
    where: { listingId },
    select: { orderId: true }
  });
  const orderIds = ordersWithListing.map((o) => o.orderId);
  if (orderIds.length === 0) return [];

  const coOccurring = await prisma.orderItem.groupBy({
    by: ["listingId"],
    where: { orderId: { in: orderIds }, listingId: { not: listingId } },
    _count: { listingId: true },
    orderBy: { _count: { listingId: "desc" } },
    take: limit
  });

  if (coOccurring.length === 0) return [];

  const listings = await prisma.listing.findMany({
    where: { id: { in: coOccurring.map((c) => c.listingId) }, status: "ACTIVE" },
    include: {
      images: { take: 1, orderBy: { position: "asc" } },
      seller: { select: { name: true, isVerified: true } }
    }
  });

  // Preserve the co-occurrence ranking order, not whatever order the DB returned them in.
  const order = coOccurring.map((c) => c.listingId);
  return listings.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
}
