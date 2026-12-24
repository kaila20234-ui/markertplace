import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/account-access";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const groupBuy = await prisma.groupBuy.findFirst({
    where: { listingId: id, status: { in: ["OPEN", "UNLOCKED"] } },
    include: { participants: { select: { buyerId: true, quantity: true } } },
    orderBy: { createdAt: "desc" }
  });
  return NextResponse.json(groupBuy);
}

const schema = z.object({
  targetQuantity: z.number().int().min(2).max(500),
  discountPercent: z.number().int().min(5).max(70),
  expiresAt: z.string().datetime()
});

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await requireApiRole("SELLER");
  if (!("userId" in access)) return access;
  const { userId } = access;

  const listing = await prisma.listing.findUnique({ where: { id } });
  if (!listing || listing.sellerId !== userId) {
    return NextResponse.json({ error: "You can only start a group buy on your own listing." }, { status: 403 });
  }

  const existing = await prisma.groupBuy.findFirst({ where: { listingId: id, status: "OPEN" } });
  if (existing) return NextResponse.json({ error: "This listing already has an open group buy." }, { status: 409 });

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  if (new Date(parsed.data.expiresAt) <= new Date()) {
    return NextResponse.json({ error: "Expiry must be in the future." }, { status: 400 });
  }

  const groupBuy = await prisma.groupBuy.create({
    data: {
      listingId: id,
      targetQuantity: parsed.data.targetQuantity,
      discountPercent: parsed.data.discountPercent,
      expiresAt: new Date(parsed.data.expiresAt)
    }
  });

  return NextResponse.json(groupBuy, { status: 201 });
}
