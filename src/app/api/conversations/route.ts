import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/account-access";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const userId = (session.user as any).id as string;

  const conversations = await prisma.conversation.findMany({
    where: { OR: [{ buyerId: userId }, { sellerId: userId }] },
    include: {
      buyer: { select: { id: true, name: true } },
      seller: { select: { id: true, name: true } },
      messages: { orderBy: { createdAt: "desc" }, take: 1 }
    },
    orderBy: { createdAt: "desc" }
  });

  return NextResponse.json(conversations);
}

export async function POST(req: NextRequest) {
  const access = await requireApiRole("BUYER");
  if (!("userId" in access)) return access;
  const { userId: buyerId } = access;

  const { sellerId } = await req.json();
  if (sellerId === buyerId) {
    return NextResponse.json({ error: "You can't message yourself." }, { status: 400 });
  }

  const conversation = await prisma.conversation.upsert({
    where: { buyerId_sellerId: { buyerId, sellerId } },
    update: {},
    create: { buyerId, sellerId }
  });

  return NextResponse.json(conversation, { status: 201 });
}
