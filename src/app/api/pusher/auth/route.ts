import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { pusherServer } from "@/lib/pusher-server";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const userId = (session.user as any).id as string;
  const isAdmin = Boolean((session.user as any).isAdmin);

  const formData = await req.formData();
  const socketId = formData.get("socket_id") as string;
  const channelName = formData.get("channel_name") as string;

  if (channelName.startsWith("private-dispute-")) {
    const orderId = channelName.replace("private-dispute-", "");
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { items: { include: { listing: { select: { sellerId: true } } } } }
    });
    const isSeller = order?.items.some((item) => item.listing.sellerId === userId);
    if (!order || (!isAdmin && order.buyerId !== userId && !isSeller)) {
      return NextResponse.json({ error: "Not a participant of this order." }, { status: 403 });
    }
    const authResponse = pusherServer.authorizeChannel(socketId, channelName, { user_id: userId });
    return NextResponse.json(authResponse);
  }

  // channelName looks like "private-conversation-<id>"
  const conversationId = channelName.replace("private-conversation-", "");

  const conversation = await prisma.conversation.findUnique({ where: { id: conversationId } });
  if (!conversation || (conversation.buyerId !== userId && conversation.sellerId !== userId)) {
    return NextResponse.json({ error: "Not a participant of this conversation." }, { status: 403 });
  }

  const authResponse = pusherServer.authorizeChannel(socketId, channelName, {
    user_id: userId
  });

  return NextResponse.json(authResponse);
}
