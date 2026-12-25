import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { escapeHtml, sendEmail } from "@/lib/email";
import { requireApiRole } from "@/lib/account-access";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const questions = await prisma.listingQuestion.findMany({
    where: { listingId: id },
    orderBy: { createdAt: "desc" },
    include: { askedBy: { select: { name: true } } }
  });
  return NextResponse.json(questions);
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await requireApiRole("BUYER");
  if (!("userId" in access)) return access;
  const { userId } = access;

  const allowed = await checkRateLimit(`question:${userId}`, 10, 60 * 60);
  if (!allowed) return NextResponse.json({ error: "Slow down a bit." }, { status: 429 });

  const listing = await prisma.listing.findUnique({ where: { id }, include: { seller: { select: { email: true } } } });
  if (!listing) return NextResponse.json({ error: "Listing not found." }, { status: 404 });

  const { questionText } = await req.json();
  if (!questionText?.trim() || questionText.length > 500) {
    return NextResponse.json({ error: "Enter a question under 500 characters." }, { status: 400 });
  }

  const question = await prisma.listingQuestion.create({
    data: { listingId: id, askedById: userId, questionText: questionText.trim() },
    include: { askedBy: { select: { name: true } } }
  });

  sendEmail({
    to: listing.seller.email,
    subject: "New question on your listing",
    html: `<p>${escapeHtml(question.askedBy.name ?? "A buyer")} asked about "${escapeHtml(listing.title)}":</p><p>"${escapeHtml(question.questionText)}"</p><p>Answer it from your listing page.</p>`
  }).catch(() => {});

  return NextResponse.json(question, { status: 201 });
}
