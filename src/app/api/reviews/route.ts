import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/account-access";

export async function POST(req: NextRequest) {
  const access = await requireApiRole("BUYER");
  if (!("userId" in access)) return access;
  const { userId: authorId } = access;

  const { orderId, rating, comment } = await req.json();

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: { include: { listing: true } }, review: true }
  });
  if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });
  if (order.buyerId !== authorId) return NextResponse.json({ error: "Not your order." }, { status: 403 });
  if (order.status !== "RELEASED") return NextResponse.json({ error: "You can only review completed orders." }, { status: 409 });
  if (order.review) return NextResponse.json({ error: "You've already reviewed this order." }, { status: 409 });

  const targetId = order.items[0]?.listing.sellerId;
  if (!targetId) return NextResponse.json({ error: "No seller found for this order." }, { status: 400 });

  const review = await prisma.review.create({
    data: { authorId, targetId, orderId, rating: Math.min(5, Math.max(1, Number(rating))), comment }
  });

  return NextResponse.json(review, { status: 201 });
}
