import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { initializePayment } from "@/lib/paystack";
import crypto from "crypto";
import { requireApiRole } from "@/lib/account-access";

const schema = z.object({
  amountKobo: z.number().int().min(100000).max(50000000), // ₦1,000 to ₦500,000
  recipientEmail: z.string().email().optional()
});

function generateGiftCardCode() {
  return `GC-${crypto.randomBytes(5).toString("hex").toUpperCase()}`;
}

export async function POST(req: NextRequest) {
  const access = await requireApiRole("BUYER");
  if (!("userId" in access)) return access;
  const { userId } = access;
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { email: true } });

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const reference = `giftcard_${crypto.randomBytes(6).toString("hex")}`;

  const giftCard = await prisma.giftCard.create({
    data: {
      code: generateGiftCardCode(),
      initialKobo: parsed.data.amountKobo,
      balanceKobo: parsed.data.amountKobo,
      purchasedById: userId,
      recipientEmail: parsed.data.recipientEmail,
      paystackRef: reference
    }
  });

  const payment = await initializePayment({
    email: user.email,
    amountKobo: parsed.data.amountKobo,
    reference,
    callbackUrl: `${process.env.NEXTAUTH_URL}/gift-cards`
  });

  return NextResponse.json({ giftCardId: giftCard.id, authorizationUrl: payment.data.authorization_url });
}
