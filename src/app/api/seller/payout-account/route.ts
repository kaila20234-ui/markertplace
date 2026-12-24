import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createTransferRecipient } from "@/lib/paystack";
import { requireApiRole } from "@/lib/account-access";

const schema = z.object({
  bankCode: z.string().min(2),
  accountNumber: z.string().min(10).max(10)
});

export async function POST(req: NextRequest) {
  const access = await requireApiRole("SELLER");
  if (!("userId" in access)) return access;

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const { userId } = access;
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return NextResponse.json({ error: "User not found." }, { status: 404 });

  let recipientCode: string | undefined;
  try {
    const recipient = await createTransferRecipient({
      name: user.name,
      accountNumber: parsed.data.accountNumber,
      bankCode: parsed.data.bankCode
    });
    recipientCode = recipient.data.recipient_code;
  } catch {
    return NextResponse.json({ error: "Couldn't verify that account with Paystack. Check the details." }, { status: 422 });
  }

  const payoutAccount = await prisma.payoutAccount.upsert({
    where: { userId },
    update: { bankCode: parsed.data.bankCode, accountNumber: parsed.data.accountNumber, recipientCode },
    create: { userId, bankCode: parsed.data.bankCode, accountNumber: parsed.data.accountNumber, recipientCode }
  });

  return NextResponse.json(payoutAccount);
}
