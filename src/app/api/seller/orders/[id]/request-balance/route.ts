import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { initializePayment } from "@/lib/paystack";
import { escapeHtml, sendEmail } from "@/lib/email";
import { requireApiRole } from "@/lib/account-access";

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await requireApiRole("SELLER");
  if (!("userId" in access)) return access;
  const { userId } = access;

  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      items: { include: { listing: true } },
      buyer: { select: { email: true } },
      installments: true
    }
  });
  if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });

  const ownsOrder = order.items.some((item) => item.listing.sellerId === userId);
  if (!ownsOrder) {
    return NextResponse.json({ error: "You can only manage orders for your own listings." }, { status: 403 });
  }
  if (order.status !== "PARTIALLY_PAID") {
    return NextResponse.json({ error: "This order isn't waiting on a balance payment." }, { status: 409 });
  }

  const balance = order.installments.find((i) => i.kind === "BALANCE");
  if (!balance) return NextResponse.json({ error: "No balance installment found for this order." }, { status: 404 });
  if (balance.status === "PAID") return NextResponse.json({ error: "The balance is already paid." }, { status: 409 });
  if (balance.paystackRef) {
    return NextResponse.json({ error: "A balance payment request was already sent." }, { status: 409 });
  }

  const reference = `balance_${order.id}_${Date.now()}`;

  const payment = await initializePayment({
    email: order.buyer.email,
    amountKobo: balance.amountKobo,
    reference,
    callbackUrl: `${process.env.NEXTAUTH_URL}/orders/${order.id}`
  });

  await prisma.orderInstallment.update({ where: { id: balance.id }, data: { paystackRef: reference } });

  await sendEmail({
    to: order.buyer.email,
    subject: "Your order is ready — final payment due",
    html: `<p>The seller is ready to fulfill order #${escapeHtml(order.id.slice(-8))}. Complete the remaining payment to proceed:</p><p><a href="${escapeHtml(payment.data.authorization_url)}">Pay the balance</a></p>`
  });

  return NextResponse.json({ requested: true });
}
