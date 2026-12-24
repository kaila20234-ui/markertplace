import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  const order = await prisma.order.findUnique({ where: { id } });
  if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });
  if (order.buyerId !== (session.user as any).id) {
    return NextResponse.json({ error: "Only the buyer can dispute this order." }, { status: 403 });
  }

  const { reason } = await req.json();

  await prisma.$transaction([
    prisma.order.update({ where: { id }, data: { status: "DISPUTED" } }),
    prisma.escrowTransaction.update({ where: { orderId: id }, data: { status: "DISPUTED", disputeReason: reason ?? null } })
  ]);

  return NextResponse.json({ status: "DISPUTED" });
}
