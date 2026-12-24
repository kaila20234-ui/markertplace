import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getServerSession(authOptions);
  if (!session?.user || !(session.user as any).isAdmin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const { decision } = await req.json(); // "action" | "dismiss"

  const report = await prisma.report.findUnique({ where: { id } });
  if (!report) return NextResponse.json({ error: "Report not found." }, { status: 404 });

  if (decision === "action") {
    if (report.targetListingId) {
      await prisma.listing.update({ where: { id: report.targetListingId }, data: { status: "REMOVED" } });
    } else if (report.targetUserId) {
      await prisma.user.update({ where: { id: report.targetUserId }, data: { isSuspended: true } });
    }
  }

  const updated = await prisma.report.update({
    where: { id },
    data: { status: decision === "action" ? "ACTIONED" : "DISMISSED", reviewedAt: new Date() }
  });

  return NextResponse.json(updated);
}
