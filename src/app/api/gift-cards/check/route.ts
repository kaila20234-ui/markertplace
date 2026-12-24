import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const code = searchParams.get("code")?.trim().toUpperCase();
  if (!code) return NextResponse.json({ error: "Enter a gift card code." }, { status: 400 });

  const giftCard = await prisma.giftCard.findUnique({ where: { code } });
  if (!giftCard || !giftCard.isPaid) {
    return NextResponse.json({ error: "That gift card code isn't valid." }, { status: 404 });
  }
  if (giftCard.expiresAt && giftCard.expiresAt < new Date()) {
    return NextResponse.json({ error: "That gift card has expired." }, { status: 400 });
  }
  if (giftCard.balanceKobo <= 0) {
    return NextResponse.json({ error: "That gift card has no remaining balance." }, { status: 400 });
  }

  return NextResponse.json({ balanceKobo: giftCard.balanceKobo });
}
