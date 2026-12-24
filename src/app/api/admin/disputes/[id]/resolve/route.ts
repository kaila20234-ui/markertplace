import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { refundTransaction } from "@/lib/paystack";
import { releaseEscrowForOrder } from "@/lib/escrow";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getServerSession(authOptions);
  if (!session?.user || !(session.user as any).isAdmin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const { decision } = await req.json();

  const order = await prisma.order.findUnique({ where: { id }, include: { escrow: true } });
  if (!order || !order.escrow) return NextResponse.json({ error: "Order or escrow not found." }, { status: 404 });

  if (decision === "refund") {
    try {
      await refundTransaction(order.escrow.paystackRef);
    } catch {
      return NextResponse.json({ error: "Refund failed at Paystack." }, { status: 502 });
    }
    await prisma.$transaction([
      prisma.order.update({ where: { id }, data: { status: "REFUNDED" } }),
      prisma.escrowTransaction.update({ where: { orderId: id }, data: { status: "REFUNDED" } })
    ]);
    return NextResponse.json({ status: "REFUNDED" });
  }

  const transfers = await releaseEscrowForOrder(id);
  return NextResponse.json({ status: "RELEASED", transfers });
}
