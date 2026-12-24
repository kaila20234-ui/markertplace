import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { notify } from "@/lib/email";
import { requireApiRole } from "@/lib/account-access";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await requireApiRole("SELLER");
  if (!("userId" in access)) return access;
  const { userId } = access;

  const offer = await prisma.offer.findUnique({
    where: { id },
    include: { listing: { select: { title: true, priceKobo: true } }, buyer: { select: { email: true } } }
  });
  if (!offer) return NextResponse.json({ error: "Offer not found." }, { status: 404 });
  if (offer.sellerId !== userId) {
    return NextResponse.json({ error: "Only the seller can respond to this offer." }, { status: 403 });
  }
  if (offer.status !== "PENDING") {
    return NextResponse.json({ error: "This offer has already been responded to." }, { status: 409 });
  }
  if (offer.expiresAt < new Date()) {
    await prisma.offer.update({ where: { id }, data: { status: "EXPIRED" } });
    return NextResponse.json({ error: "This offer has expired." }, { status: 409 });
  }

  const { decision, counterAmountKobo } = await req.json(); // "accept" | "reject" | "counter"

  if (decision === "counter") {
    if (!counterAmountKobo || counterAmountKobo <= 0 || counterAmountKobo >= offer.listing.priceKobo) {
      return NextResponse.json({ error: "Counter-offer must be below the asking price." }, { status: 400 });
    }
    const updated = await prisma.offer.update({
      where: { id },
      data: { status: "COUNTERED", counterAmountKobo, respondedAt: new Date() }
    });
    notify.offerResponse(offer.buyer.email, offer.listing.title, "countered", counterAmountKobo).catch(() => {});
    return NextResponse.json(updated);
  }

  const status = decision === "accept" ? "ACCEPTED" : "REJECTED";
  const updated = await prisma.offer.update({ where: { id }, data: { status, respondedAt: new Date() } });
  notify.offerResponse(offer.buyer.email, offer.listing.title, status === "ACCEPTED" ? "accepted" : "rejected").catch(() => {});

  return NextResponse.json(updated);
}
