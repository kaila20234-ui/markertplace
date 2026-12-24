import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/account-access";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ listingId: string }> }) {
  const { listingId } = await params;
  const access = await requireApiRole("BUYER");
  if (!("userId" in access)) return NextResponse.json({ wishlisted: false });
  const { userId } = access;
  const item = await prisma.wishlistItem.findUnique({ where: { userId_listingId: { userId, listingId } } });
  return NextResponse.json({ wishlisted: Boolean(item) });
}

export async function POST(_req: NextRequest, { params }: { params: Promise<{ listingId: string }> }) {
  const { listingId } = await params;
  const access = await requireApiRole("BUYER");
  if (!("userId" in access)) return access;
  const { userId } = access;

  const existing = await prisma.wishlistItem.findUnique({ where: { userId_listingId: { userId, listingId } } });

  if (existing) {
    await prisma.wishlistItem.delete({ where: { id: existing.id } });
    return NextResponse.json({ wishlisted: false });
  }

  await prisma.wishlistItem.create({ data: { userId, listingId } });
  return NextResponse.json({ wishlisted: true });
}
