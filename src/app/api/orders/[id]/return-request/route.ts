import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { escapeHtml, sendEmail } from "@/lib/email";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const userId = (session.user as any).id as string;

  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      returnRequest: true,
      items: { include: { listing: { include: { seller: { select: { email: true } } } } } }
    }
  });
  if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });
  if (order.buyerId !== userId) return NextResponse.json({ error: "Only the buyer can request a return." }, { status: 403 });
  if (order.status !== "PAID_IN_ESCROW" && order.status !== "SHIPPED") {
    return NextResponse.json({ error: "Returns can only be requested before you confirm delivery — after that, use a dispute instead." }, { status: 409 });
  }
  if (order.returnRequest) return NextResponse.json({ error: "A return request already exists for this order." }, { status: 409 });

  const { reason } = await req.json();
  if (!reason?.trim()) return NextResponse.json({ error: "Explain why you'd like to return this." }, { status: 400 });

  const returnRequest = await prisma.returnRequest.create({ data: { orderId: id, reason: reason.trim() } });

  const sellerEmails = [...new Set(order.items.map((i) => i.listing.seller.email))];
  for (const email of sellerEmails) {
    sendEmail({
      to: email,
      subject: "A buyer requested a return",
      html: `<p>The buyer on order #${escapeHtml(id.slice(-8))} requested a return: "${escapeHtml(returnRequest.reason)}". Respond from your seller dashboard.</p>`
    }).catch(() => {});
  }

  return NextResponse.json(returnRequest, { status: 201 });
}
