import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { escapeHtml, sendEmail } from "@/lib/email";
import { requireApiRole } from "@/lib/account-access";

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await requireApiRole("BUYER");
  if (!("userId" in access)) return access;
  const { userId: buyerId } = access;

  const groupBuy = await prisma.groupBuy.findUnique({
    where: { id },
    include: { participants: { include: { buyer: { select: { email: true } } } }, listing: { select: { title: true, slug: true } } }
  });
  if (!groupBuy) return NextResponse.json({ error: "Group buy not found." }, { status: 404 });
  if (groupBuy.status !== "OPEN") return NextResponse.json({ error: "This group buy is no longer open." }, { status: 409 });
  if (groupBuy.expiresAt < new Date()) return NextResponse.json({ error: "This group buy has expired." }, { status: 409 });
  if (groupBuy.participants.some((p) => p.buyerId === buyerId)) {
    return NextResponse.json({ error: "You've already joined this group buy." }, { status: 409 });
  }

  await prisma.groupBuyParticipant.create({ data: { groupBuyId: id, buyerId } });

  const newCount = groupBuy.participants.length + 1;
  let unlocked = false;
  if (newCount >= groupBuy.targetQuantity) {
    await prisma.groupBuy.update({ where: { id }, data: { status: "UNLOCKED" } });
    unlocked = true;

    const joiner = await prisma.user.findUnique({ where: { id: buyerId }, select: { email: true } });
    const allEmails = [...groupBuy.participants.map((p) => p.buyer.email), joiner?.email].filter(Boolean) as string[];
    const listingUrl = `${process.env.NEXTAUTH_URL}/listings/${groupBuy.listing.slug}`;
    for (const email of allEmails) {
      sendEmail({
        to: email,
        subject: "Your group buy unlocked!",
        html: `<p>Enough people joined — "${escapeHtml(groupBuy.listing.title)}" is now available at ${groupBuy.discountPercent}% off. <a href="${escapeHtml(listingUrl)}">Complete your purchase</a> to lock in the price.</p>`
      }).catch(() => {});
    }
  }

  return NextResponse.json({ joined: true, currentQuantity: newCount, unlocked });
}
