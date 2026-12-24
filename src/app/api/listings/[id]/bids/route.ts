import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { pusherServer } from "@/lib/pusher-server";
import { requireApiRole } from "@/lib/account-access";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const bids = await prisma.bid.findMany({
    where: { listingId: id },
    orderBy: { amountKobo: "desc" },
    take: 20,
    include: { bidder: { select: { name: true } } }
  });
  return NextResponse.json(bids);
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await requireApiRole("BUYER");
  if (!("userId" in access)) return access;
  const { userId: bidderId } = access;

  const allowed = await checkRateLimit(`bid:${bidderId}`, 20, 60);
  if (!allowed) return NextResponse.json({ error: "Slow down a bit." }, { status: 429 });

  const listing = await prisma.listing.findUnique({
    where: { id },
    include: { bids: { orderBy: { amountKobo: "desc" }, take: 1 } }
  });
  if (!listing || !listing.isAuction) {
    return NextResponse.json({ error: "This listing isn't an auction." }, { status: 400 });
  }
  if (listing.sellerId === bidderId) {
    return NextResponse.json({ error: "You can't bid on your own listing." }, { status: 400 });
  }
  if (listing.auctionClosed || (listing.auctionEndsAt && listing.auctionEndsAt < new Date())) {
    return NextResponse.json({ error: "This auction has ended." }, { status: 409 });
  }

  const { amountKobo } = await req.json();
  if (typeof amountKobo !== "number" || !Number.isInteger(amountKobo)) {
    return NextResponse.json({ error: "Enter a valid bid amount." }, { status: 400 });
  }

  const currentHigh = listing.bids[0]?.amountKobo ?? listing.startingBidKobo ?? 0;
  const minIncrement = listing.minBidIncrementKobo ?? 50000;
  const minValidBid = listing.bids[0] ? currentHigh + minIncrement : currentHigh;

  if (amountKobo < minValidBid) {
    return NextResponse.json(
      { error: `Your bid must be at least ${(minValidBid / 100).toLocaleString()}.` },
      { status: 400 }
    );
  }

  const bid = await prisma.bid.create({
    data: { listingId: id, bidderId, amountKobo },
    include: { bidder: { select: { name: true } } }
  });

  await pusherServer.trigger(`listing-auction-${id}`, "new-bid", bid).catch(() => {});

  return NextResponse.json(bid, { status: 201 });
}
