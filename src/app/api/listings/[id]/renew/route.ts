import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/account-access";

const LISTING_LIFETIME_DAYS = 60;

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await requireApiRole("SELLER");
  if (!("userId" in access)) return access;
  const { userId } = access;

  const listing = await prisma.listing.findUnique({ where: { id } });
  if (!listing || listing.sellerId !== userId) {
    return NextResponse.json({ error: "Listing not found." }, { status: 404 });
  }

  // Renewing a listing that was auto-expired still counts against the seller's active
  // listing limit again, same as creating a new one — check the same way listing creation does.
  if (listing.status !== "ACTIVE") {
    const [activeListingCount, subscription, user] = await Promise.all([
      prisma.listing.count({ where: { sellerId: userId, status: "ACTIVE" } }),
      prisma.subscription.findFirst({
        where: { userId, status: "ACTIVE" },
        include: { plan: true },
        orderBy: { startedAt: "desc" }
      }),
      prisma.user.findUnique({ where: { id: userId }, select: { bonusListingSlots: true } })
    ]);
    const maxListings = (subscription?.plan.maxListings ?? 5) + (user?.bonusListingSlots ?? 0);
    if (activeListingCount >= maxListings) {
      return NextResponse.json(
        { error: `Your plan allows up to ${maxListings} active listings. Remove or upgrade to renew this one.` },
        { status: 403 }
      );
    }
  }

  const updated = await prisma.listing.update({
    where: { id },
    data: {
      status: "ACTIVE",
      expiresAt: new Date(Date.now() + LISTING_LIFETIME_DAYS * 24 * 60 * 60 * 1000)
    }
  });

  return NextResponse.json(updated);
}
