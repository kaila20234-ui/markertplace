import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { pusherServer } from "@/lib/pusher-server";
import { checkRateLimit } from "@/lib/rate-limit";

async function assertParticipant(conversationId: string, userId: string) {
  const conversation = await prisma.conversation.findUnique({ where: { id: conversationId } });
  if (!conversation) return null;
  if (conversation.buyerId !== userId && conversation.sellerId !== userId) return null;
  return conversation;
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const userId = (session.user as any).id as string;

  const conversation = await assertParticipant(id, userId);
  if (!conversation) return NextResponse.json({ error: "Conversation not found." }, { status: 404 });

  const messages = await prisma.message.findMany({
    where: { conversationId: id },
    orderBy: { createdAt: "asc" },
    include: { sender: { select: { id: true, name: true } } }
  });

  return NextResponse.json(messages);
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const userId = (session.user as any).id as string;

  const conversation = await assertParticipant(id, userId);
  if (!conversation) return NextResponse.json({ error: "Conversation not found." }, { status: 404 });

  const allowed = await checkRateLimit(`message:${userId}`, 30, 60); // 30 messages per minute
  if (!allowed) {
    return NextResponse.json({ error: "You're sending messages too quickly. Slow down a bit." }, { status: 429 });
  }

  const { body } = await req.json();
  if (!body?.trim()) return NextResponse.json({ error: "Message can't be empty." }, { status: 400 });

  const message = await prisma.message.create({
    data: { conversationId: id, senderId: userId, body: body.trim() },
    include: { sender: { select: { id: true, name: true } } }
  });

  await pusherServer.trigger(`private-conversation-${id}`, "new-message", message);

  return NextResponse.json(message, { status: 201 });
}
