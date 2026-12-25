import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { refundTransaction } from "@/lib/paystack";
import { escapeHtml, sendEmail } from "@/lib/email";
import { requireApiRole } from "@/lib/account-access";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await requireApiRole("SELLER");
  if (!("userId" in access)) return access;
  const { userId } = access;

  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      returnRequest: true,
      escrow: true,
      items: { include: { listing: true } },
      buyer: { select: { email: true } }
    }
  });
  if (!order || !order.returnRequest) return NextResponse.json({ error: "No return request found." }, { status: 404 });

  const isSeller = order.items.some((item) => item.listing.sellerId === userId);
  if (!isSeller) return NextResponse.json({ error: "Only the seller can respond to this." }, { status: 403 });
  if (order.returnRequest.status !== "REQUESTED") {
    return NextResponse.json({ error: "This return request has already been resolved." }, { status: 409 });
  }

  const { decision, sellerNote } = await req.json();

  if (decision === "decline") {
    await prisma.returnRequest.update({
      where: { orderId: id },
      data: { status: "DECLINED", sellerNote, respondedAt: new Date() }
    });
    sendEmail({
      to: order.buyer.email,
      subject: "Your return request was declined",
      html: `<p>The seller declined your return request for order #${escapeHtml(id.slice(-8))}${sellerNote ? `: "${escapeHtml(sellerNote)}"` : "."}. If you still have a concern, you can raise a dispute instead.</p>`
    }).catch(() => {});
    return NextResponse.json({ status: "DECLINED" });
  }

  if (decision === "approve") {
    if (!order.escrow) return NextResponse.json({ error: "No escrow found for this order." }, { status: 409 });
    try {
      await refundTransaction(order.escrow.paystackRef);
    } catch {
      return NextResponse.json({ error: "Refund failed at Paystack. Try again shortly." }, { status: 502 });
    }

    await prisma.$transaction([
      prisma.order.update({ where: { id }, data: { status: "REFUNDED" } }),
      prisma.escrowTransaction.update({ where: { orderId: id }, data: { status: "REFUNDED" } }),
      prisma.returnRequest.update({ where: { orderId: id }, data: { status: "REFUNDED", sellerNote, respondedAt: new Date() } })
    ]);

    sendEmail({
      to: order.buyer.email,
      subject: "Your return was approved and refunded",
      html: `<p>The seller approved your return for order #${escapeHtml(id.slice(-8))} and your payment has been refunded.</p>`
    }).catch(() => {});

    return NextResponse.json({ status: "REFUNDED" });
  }

  return NextResponse.json({ error: "Invalid decision." }, { status: 400 });
}
