import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const state = searchParams.get("state");

  const points = await prisma.pickupPoint.findMany({
    where: { isActive: true, ...(state && { state }) },
    orderBy: { name: "asc" }
  });

  return NextResponse.json(points);
}
