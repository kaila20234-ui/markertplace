import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getStorefrontFeatures } from "@/lib/storefront-tier";
import { requireApiRole } from "@/lib/account-access";

const MAX_PINNED = 4;

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await requireApiRole("SELLER");
  if (!("userId" in access)) return access;
  const { userId } = access;

  const listing = await prisma.listing.findUnique({ where: { id } });
  if (!listing || listing.sellerId !== userId) {
    return NextResponse.json({ error: "Listing not found." }, { status: 404 });
  }

  const subscription = await prisma.subscription.findFirst({
    where: { userId, status: "ACTIVE" },
    include: { plan: true },
    orderBy: { startedAt: "desc" }
  });
  if (!getStorefrontFeatures(subscription?.plan.name).pinnedProducts) {
    return NextResponse.json({ error: "Pinning products requires the Pro plan or higher." }, { status: 403 });
  }

  const { pin } = await req.json();

  if (pin) {
    const pinnedCount = await prisma.listing.count({ where: { sellerId: userId, isPinned: true } });
    if (pinnedCount >= MAX_PINNED) {
      return NextResponse.json({ error: `You can pin up to ${MAX_PINNED} products.` }, { status: 409 });
    }
  }

  const updated = await prisma.listing.update({
    where: { id },
    data: { isPinned: Boolean(pin), pinnedPosition: pin ? Date.now() : null }
  });
  return NextResponse.json(updated);
}
