import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { notify } from "@/lib/email";
import { smsNotify } from "@/lib/sms";
import { buildTrackingUrl } from "@/lib/courier";
import { requireApiRole } from "@/lib/account-access";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await requireApiRole("SELLER");
  if (!("userId" in access)) return access;
  const { userId } = access;

  const order = await prisma.order.findUnique({
    where: { id },
    include: { items: { include: { listing: true } }, buyer: { select: { email: true, phone: true } } }
  });
  if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });

  const ownsOrder = order.items.some((item) => item.listing.sellerId === userId);
  if (!ownsOrder) {
    return NextResponse.json({ error: "You can only update orders for your own listings." }, { status: 403 });
  }
  if (order.status !== "PAID_IN_ESCROW") {
    return NextResponse.json({ error: "This order isn't ready to ship yet." }, { status: 409 });
  }

  const { photoUrl, courierName, trackingNumber } = await req.json().catch(() => ({}));
  const trackingUrl = courierName && trackingNumber ? buildTrackingUrl(courierName, trackingNumber) : null;

  const updated = await prisma.order.update({
    where: { id },
    data: {
      status: "SHIPPED",
      ...(photoUrl && { shipmentPhotoUrl: photoUrl }),
      ...(courierName && { courierName }),
      ...(trackingNumber && { trackingNumber }),
      ...(trackingUrl && { trackingUrl })
    }
  });
  notify.orderShippedToBuyer(order.buyer.email, id).catch(() => {});
  if (order.buyer.phone) smsNotify.orderShippedToBuyer(order.buyer.phone, id).catch(() => {});
  return NextResponse.json(updated);
}
