import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { pusherServer } from "@/lib/pusher-server";
import { checkRateLimit } from "@/lib/rate-limit";

async function getRole(orderId: string, userId: string, isAdmin: boolean) {
  if (isAdmin) return "admin";
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: { include: { listing: { select: { sellerId: true } } } } }
  });
  if (!order) return null;
  if (order.buyerId === userId) return "buyer";
  if (order.items.some((item) => item.listing.sellerId === userId)) return "seller";
  return null;
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const userId = (session.user as any).id as string;
  const isAdmin = Boolean((session.user as any).isAdmin);

  const role = await getRole(id, userId, isAdmin);
  if (!role) return NextResponse.json({ error: "Not a participant of this order." }, { status: 403 });

  const messages = await prisma.disputeMessage.findMany({
    where: { orderId: id },
    orderBy: { createdAt: "asc" },
    include: { sender: { select: { name: true } } }
  });

  return NextResponse.json(messages);
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const userId = (session.user as any).id as string;
  const isAdmin = Boolean((session.user as any).isAdmin);

  const role = await getRole(id, userId, isAdmin);
  if (!role) return NextResponse.json({ error: "Not a participant of this order." }, { status: 403 });

  const allowed = await checkRateLimit(`dispute-message:${userId}`, 30, 60);
  if (!allowed) return NextResponse.json({ error: "Slow down a bit." }, { status: 429 });

  const { body } = await req.json();
  if (!body?.trim()) return NextResponse.json({ error: "Message can't be empty." }, { status: 400 });

  const message = await prisma.disputeMessage.create({
    data: { orderId: id, senderId: userId, senderRole: role, body: body.trim() },
    include: { sender: { select: { name: true } } }
  });

  await pusherServer.trigger(`private-dispute-${id}`, "new-message", message);

  return NextResponse.json(message, { status: 201 });
}
