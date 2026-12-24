import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/account-access";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await requireApiRole("BUYER");
  if (!("userId" in access)) return access;
  const { userId } = access;

  const offer = await prisma.offer.findUnique({ where: { id } });
  if (!offer) return NextResponse.json({ error: "Offer not found." }, { status: 404 });
  if (offer.buyerId !== userId) {
    return NextResponse.json({ error: "Only the buyer can respond to this counter-offer." }, { status: 403 });
  }
  if (offer.status !== "COUNTERED") {
    return NextResponse.json({ error: "There's no counter-offer to respond to." }, { status: 409 });
  }

  const { decision } = await req.json(); // "accept" | "reject"
  const status = decision === "accept" ? "ACCEPTED" : "REJECTED";

  // Accepting a counter locks in the counter amount as the final offer amount,
  // so checkout redemption always reads from offerAmountKobo.
  const updated = await prisma.offer.update({
    where: { id },
    data: {
      status,
      offerAmountKobo: status === "ACCEPTED" ? offer.counterAmountKobo ?? offer.offerAmountKobo : offer.offerAmountKobo
    }
  });

  return NextResponse.json(updated);
}
