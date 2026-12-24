import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/account-access";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ sellerId: string }> }) {
  const { sellerId } = await params;
  const access = await requireApiRole("BUYER");
  if (!("userId" in access)) return NextResponse.json({ following: false });
  const { userId: followerId } = access;

  const follow = await prisma.storeFollow.findUnique({ where: { followerId_sellerId: { followerId, sellerId } } });
  return NextResponse.json({ following: Boolean(follow) });
}

export async function POST(_req: NextRequest, { params }: { params: Promise<{ sellerId: string }> }) {
  const { sellerId } = await params;
  const access = await requireApiRole("BUYER");
  if (!("userId" in access)) return access;
  const { userId: followerId } = access;

  if (followerId === sellerId) {
    return NextResponse.json({ error: "You can't follow your own store." }, { status: 400 });
  }

  const existing = await prisma.storeFollow.findUnique({ where: { followerId_sellerId: { followerId, sellerId } } });

  if (existing) {
    await prisma.storeFollow.delete({ where: { id: existing.id } });
    return NextResponse.json({ following: false });
  }

  await prisma.storeFollow.create({ data: { followerId, sellerId } });
  return NextResponse.json({ following: true });
}
