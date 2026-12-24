import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/account-access";

export async function GET() {
  const access = await requireApiRole("BUYER");
  if (!("userId" in access)) return access;
  const { userId } = access;

  const searches = await prisma.savedSearch.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" }
  });
  return NextResponse.json(searches);
}

export async function POST(req: NextRequest) {
  const access = await requireApiRole("BUYER");
  if (!("userId" in access)) return access;
  const { userId } = access;

  const { query, categoryId, location, maxPriceKobo } = await req.json();
  if (!query && !categoryId && !location) {
    return NextResponse.json({ error: "Add at least a keyword, category, or location." }, { status: 400 });
  }

  const search = await prisma.savedSearch.create({
    data: { userId, query: query || null, categoryId: categoryId || null, location: location || null, maxPriceKobo: maxPriceKobo || null }
  });

  return NextResponse.json(search, { status: 201 });
}
