import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { releaseEscrowForOrder } from "@/lib/escrow";

// This is the moment that closes the trust loop we designed:
// buyer confirms → escrow releases → each seller in the order gets paid (minus commission).
export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  const order = await prisma.order.findUnique({ where: { id } });
  if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });
  if (order.buyerId !== (session.user as any).id) {
    return NextResponse.json({ error: "Only the buyer can confirm this delivery." }, { status: 403 });
  }
  if (order.status !== "PAID_IN_ESCROW" && order.status !== "SHIPPED") {
    return NextResponse.json({ error: "This order isn't ready for confirmation yet." }, { status: 409 });
  }

  const transfers = await releaseEscrowForOrder(id);
  return NextResponse.json({ status: "RELEASED", transfers });
}
