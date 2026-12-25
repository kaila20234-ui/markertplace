import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { escapeHtml, sendEmail } from "@/lib/email";
import { requireApiRole } from "@/lib/account-access";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await requireApiRole("SELLER");
  if (!("userId" in access)) return access;
  const { userId } = access;

  const question = await prisma.listingQuestion.findUnique({
    where: { id },
    include: { listing: { select: { sellerId: true, title: true } }, askedBy: { select: { email: true } } }
  });
  if (!question) return NextResponse.json({ error: "Question not found." }, { status: 404 });
  if (question.listing.sellerId !== userId) {
    return NextResponse.json({ error: "Only the seller can answer this." }, { status: 403 });
  }

  const { answerText } = await req.json();
  if (!answerText?.trim() || answerText.length > 500) {
    return NextResponse.json({ error: "Enter an answer under 500 characters." }, { status: 400 });
  }
  const trimmedAnswer = answerText.trim();

  const updated = await prisma.listingQuestion.update({
    where: { id },
    data: { answerText: trimmedAnswer, answeredAt: new Date() }
  });

  sendEmail({
    to: question.askedBy.email,
    subject: "Your question was answered",
    html: `<p>The seller answered your question about "${escapeHtml(question.listing.title)}":</p><p>"${escapeHtml(trimmedAnswer)}"</p>`
  }).catch(() => {});

  return NextResponse.json(updated);
}
