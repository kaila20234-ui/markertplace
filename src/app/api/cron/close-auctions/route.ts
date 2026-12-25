import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { escapeHtml, sendEmail } from "@/lib/email";

export async function POST(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  if (!process.env.CRON_SECRET || authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const expiredAuctions = await prisma.listing.findMany({
    where: { isAuction: true, auctionClosed: false, auctionEndsAt: { lte: new Date() } },
    include: { bids: { orderBy: { amountKobo: "desc" }, take: 1 } }
  });

  const results: { listingId: string; status: string }[] = [];

  for (const listing of expiredAuctions) {
    const winningBid = listing.bids[0];

    await prisma.listing.update({ where: { id: listing.id }, data: { auctionClosed: true } });

    if (!winningBid) {
      // No bids at all — just close it, nothing to sell.
      await prisma.listing.update({ where: { id: listing.id }, data: { status: "EXPIRED" } });
      results.push({ listingId: listing.id, status: "no_bids" });
      continue;
    }

    // Reuse the existing offer machinery: an ACCEPTED, unexpired offer at the winning
    // bid amount gives the winner the exact same "buy at this locked-in price" checkout
    // flow that a negotiated offer already uses — no separate auction-checkout path needed.
    const offer = await prisma.offer.create({
      data: {
        listingId: listing.id,
        buyerId: winningBid.bidderId,
        sellerId: listing.sellerId,
        offerAmountKobo: winningBid.amountKobo,
        status: "ACCEPTED",
        respondedAt: new Date(),
        expiresAt: new Date(Date.now() + 48 * 60 * 60 * 1000) // 48 hours to complete checkout
      }
    });

    const winner = await prisma.user.findUnique({ where: { id: winningBid.bidderId }, select: { email: true } });
    if (winner) {
      sendEmail({
        to: winner.email,
        subject: "You won the auction!",
        html: `<p>You won the auction for "${escapeHtml(listing.title)}" at ${(winningBid.amountKobo / 100).toLocaleString()}. Complete checkout within 48 hours: <a href="${escapeHtml(`${process.env.NEXTAUTH_URL}/listings/${listing.slug}?offerId=${offer.id}`)}">Buy now</a></p>`
      }).catch(() => {});
    }

    results.push({ listingId: listing.id, status: "closed_with_winner" });
  }

  return NextResponse.json({ processed: results.length, results });
}

export async function GET(req: NextRequest) {
  return POST(req);
}
