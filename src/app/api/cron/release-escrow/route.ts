import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { releaseEscrowForOrder } from "@/lib/escrow";

// Call this on a schedule (e.g. daily) from Vercel Cron, GitHub Actions, or any external
// scheduler — protected by CRON_SECRET so only your scheduler can trigger it, not the public.
export async function POST(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  if (!process.env.CRON_SECRET || authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const overdue = await prisma.escrowTransaction.findMany({
    where: { status: "HELD", autoReleaseAt: { lte: new Date() } }
  });

  const results: { orderId: string; status: string }[] = [];

  for (const escrow of overdue) {
    const order = await prisma.order.findUnique({ where: { id: escrow.orderId } });
    // Only fully-paid orders are eligible for auto-release. A PARTIALLY_PAID
    // installment order must never hit this path — its escrow only covers the
    // deposit, and releasing it would pay the seller as if the balance had been
    // paid when it hasn't been.
    if (!order || order.status !== "PAID_IN_ESCROW" && order.status !== "SHIPPED") {
      results.push({ orderId: escrow.orderId, status: "skipped" });
      continue;
    }
    try {
      await releaseEscrowForOrder(escrow.orderId);
      results.push({ orderId: escrow.orderId, status: "released" });
    } catch {
      results.push({ orderId: escrow.orderId, status: "failed" });
    }
  }

  return NextResponse.json({ processed: results.length, results });
}

// Also allow GET so simple cron pingers (like cron-job.org) that only send GET still work.
export async function GET(req: NextRequest) {
  return POST(req);
}
