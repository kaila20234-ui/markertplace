import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { notify } from "@/lib/email";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getServerSession(authOptions);
  if (!session?.user || !(session.user as any).isAdmin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const { decision } = await req.json();
  const doc = await prisma.verificationDocument.findUnique({
    where: { id },
    include: { user: { select: { email: true } } }
  });
  if (!doc) return NextResponse.json({ error: "Not found." }, { status: 404 });

  const status = decision === "approve" ? "APPROVED" : "REJECTED";
  await prisma.verificationDocument.update({ where: { id }, data: { status, reviewedAt: new Date() } });

  if (status === "APPROVED") {
    await prisma.user.update({ where: { id: doc.userId }, data: { isVerified: true, verifiedAt: new Date() } });
  }

  notify.verificationDecision(doc.user.email, status === "APPROVED").catch(() => {});

  return NextResponse.json({ status });
}
