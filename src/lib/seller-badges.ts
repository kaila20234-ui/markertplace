import { prisma } from "@/lib/prisma";

export type SellerTier = "Gold" | "Silver" | "Bronze" | null;

// Deliberately conservative thresholds and minimum review counts — a seller with 2
// five-star reviews shouldn't outrank one with 50 genuinely excellent ones, so rating
// thresholds only count once there's enough data behind them.
export function computeTier(completedOrderCount: number, avgRating: number | null, reviewCount: number): SellerTier {
  if (completedOrderCount >= 100 && avgRating !== null && avgRating >= 4.5 && reviewCount >= 10) return "Gold";
  if (completedOrderCount >= 20 && avgRating !== null && avgRating >= 4.0 && reviewCount >= 5) return "Silver";
  if (completedOrderCount >= 5) return "Bronze";
  return null;
}

export async function getSellerMilestones(sellerId: string) {
  const [completedOrderCount, reviews, followerCount] = await Promise.all([
    prisma.order.count({
      where: { status: "RELEASED", items: { some: { listing: { sellerId } } } }
    }),
    prisma.review.findMany({ where: { targetId: sellerId }, select: { rating: true } }),
    prisma.storeFollow.count({ where: { sellerId } })
  ]);

  const avgRating = reviews.length ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length : null;
  const tier = computeTier(completedOrderCount, avgRating, reviews.length);

  const badges: string[] = [];
  if (completedOrderCount >= 500) badges.push("500+ orders completed");
  else if (completedOrderCount >= 100) badges.push("100+ orders completed");
  else if (completedOrderCount >= 10) badges.push("10+ orders completed");

  if (avgRating !== null && avgRating >= 4.5 && reviews.length >= 5) badges.push("Highly rated");
  if (followerCount >= 50) badges.push(`${followerCount}+ followers`);

  return { completedOrderCount, avgRating, reviewCount: reviews.length, followerCount, badges, tier };
}

// Approximates "usually replies within X" from the seller's most recent conversations —
// looks at the gap between a buyer's first message and the seller's first reply.
export async function getSellerResponseTime(sellerId: string): Promise<string | null> {
  const conversations = await prisma.conversation.findMany({
    where: { sellerId },
    orderBy: { createdAt: "desc" },
    take: 20,
    include: { messages: { orderBy: { createdAt: "asc" }, take: 10 } }
  });

  const gapsMinutes: number[] = [];
  for (const convo of conversations) {
    const firstBuyerMsg = convo.messages.find((m) => m.senderId === convo.buyerId);
    if (!firstBuyerMsg) continue;
    const firstSellerReply = convo.messages.find(
      (m) => m.senderId === convo.sellerId && m.createdAt > firstBuyerMsg.createdAt
    );
    if (!firstSellerReply) continue;
    const gapMs = firstSellerReply.createdAt.getTime() - firstBuyerMsg.createdAt.getTime();
    gapsMinutes.push(gapMs / 60000);
  }

  if (gapsMinutes.length < 3) return null; // not enough data to make a fair claim

  const avgMinutes = gapsMinutes.reduce((sum, m) => sum + m, 0) / gapsMinutes.length;

  if (avgMinutes < 60) return "Usually replies within an hour";
  if (avgMinutes < 24 * 60) return "Usually replies within a day";
  return null; // slower than a day isn't worth advertising as a trust signal
}
