import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  if (!process.env.CRON_SECRET || authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const result = await prisma.groupBuy.updateMany({
    where: { status: "OPEN", expiresAt: { lte: new Date() } },
    data: { status: "EXPIRED" }
  });

  return NextResponse.json({ expired: result.count });
}

export async function GET(req: NextRequest) {
  return POST(req);
}
