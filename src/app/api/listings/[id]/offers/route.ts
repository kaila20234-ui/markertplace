import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { notify } from "@/lib/email";
import { requireApiRole } from "@/lib/account-access";

const OFFER_EXPIRY_HOURS = 48;

const offerSchema = z.object({ offerAmountKobo: z.number().int().positive() });

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await requireApiRole("BUYER");
  if (!("userId" in access)) return access;
  const { userId: buyerId } = access;

  const allowed = await checkRateLimit(`offer:${buyerId}`, 20, 60 * 60);
  if (!allowed) return NextResponse.json({ error: "Too many offers sent. Try again later." }, { status: 429 });

  const body = await req.json();
  const parsed = offerSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const listing = await prisma.listing.findUnique({
    where: { id },
    include: { seller: { select: { id: true, email: true } } }
  });
  if (!listing || listing.status !== "ACTIVE") {
    return NextResponse.json({ error: "This listing isn't available." }, { status: 404 });
  }
  if (listing.sellerId === buyerId) {
    return NextResponse.json({ error: "You can't make an offer on your own listing." }, { status: 400 });
  }
  if (parsed.data.offerAmountKobo >= listing.priceKobo) {
    return NextResponse.json({ error: "Your offer should be below the asking price." }, { status: 400 });
  }

  // Superseding any earlier pending offer from this buyer on this listing rather than
  // stacking duplicates — only the latest offer matters to the seller.
  await prisma.offer.updateMany({
    where: { listingId: id, buyerId, status: "PENDING" },
    data: { status: "EXPIRED" }
  });

  const offer = await prisma.offer.create({
    data: {
      listingId: id,
      buyerId,
      sellerId: listing.sellerId,
      offerAmountKobo: parsed.data.offerAmountKobo,
      expiresAt: new Date(Date.now() + OFFER_EXPIRY_HOURS * 60 * 60 * 1000)
    }
  });

  notify
    .newOffer(listing.seller.email, listing.title, parsed.data.offerAmountKobo)
    .catch(() => {});

  return NextResponse.json(offer, { status: 201 });
}
