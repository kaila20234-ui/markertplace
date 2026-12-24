import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user || !(session.user as any).isAdmin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const body = await req.json();
  const data: { commissionRate?: number; currencyCode?: string } = {};

  if (body.commissionRate !== undefined) {
    if (typeof body.commissionRate !== "number" || body.commissionRate < 0 || body.commissionRate > 1) {
      return NextResponse.json({ error: "Commission rate must be between 0 and 1." }, { status: 400 });
    }
    data.commissionRate = body.commissionRate;
  }

  if (body.currencyCode !== undefined) {
    if (typeof body.currencyCode !== "string" || body.currencyCode.length !== 3) {
      return NextResponse.json({ error: "Currency code must be a 3-letter ISO code." }, { status: 400 });
    }
    data.currencyCode = body.currencyCode.toUpperCase();
  }

  const settings = await prisma.platformSettings.upsert({
    where: { id: "singleton" },
    update: data,
    create: { id: "singleton", ...data }
  });

  return NextResponse.json(settings);
}
