import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  if (!process.env.CRON_SECRET || authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const expired = await prisma.subscription.findMany({
    where: {
      status: { in: ["ACTIVE", "PAST_DUE"] },
      currentPeriodEnd: { lte: new Date() },
      OR: [{ cancelAtPeriodEnd: true }, { status: "PAST_DUE" }]
    }
  });

  const freePlan = await prisma.plan.findUnique({ where: { name: "Free" } });

  for (const sub of expired) {
    await prisma.subscription.update({ where: { id: sub.id }, data: { status: "CANCELED" } });
    if (freePlan) {
      await prisma.subscription.create({
        data: {
          userId: sub.userId,
          planId: freePlan.id,
          currentPeriodEnd: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000)
        }
      });
    }
  }

  return NextResponse.json({ downgraded: expired.length });
}

export async function GET(req: NextRequest) {
  return POST(req);
}
