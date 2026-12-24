import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { notify } from "@/lib/email";

export async function POST(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  if (!process.env.CRON_SECRET || authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const now = new Date();
  const in3Days = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);

  // Warn sellers whose listings are about to expire, once, three days out.
  const expiringSoon = await prisma.listing.findMany({
    where: { status: "ACTIVE", expiresAt: { gte: now, lte: in3Days } },
    include: { seller: { select: { email: true } } }
  });
  for (const listing of expiringSoon) {
    const url = `${process.env.NEXTAUTH_URL}/listings/${listing.slug}`;
    notify.listingExpiringSoon(listing.seller.email, listing.title, url).catch(() => {});
  }

  // Actually expire anything past its date.
  const expired = await prisma.listing.findMany({
    where: { status: "ACTIVE", expiresAt: { lt: now } },
    include: { seller: { select: { email: true } } }
  });
  for (const listing of expired) {
    await prisma.listing.update({ where: { id: listing.id }, data: { status: "EXPIRED" } });
    const url = `${process.env.NEXTAUTH_URL}/listings/${listing.slug}`;
    notify.listingExpired(listing.seller.email, listing.title, url).catch(() => {});
  }

  return NextResponse.json({ warnedCount: expiringSoon.length, expiredCount: expired.length });
}

export async function GET(req: NextRequest) {
  return POST(req);
}
