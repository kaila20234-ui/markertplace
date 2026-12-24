import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user || !(session.user as any).isAdmin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const { listingIds } = await req.json();
  if (!Array.isArray(listingIds) || listingIds.length === 0) {
    return NextResponse.json({ error: "No listings selected." }, { status: 400 });
  }

  const result = await prisma.listing.updateMany({
    where: { id: { in: listingIds } },
    data: { status: "REMOVED" }
  });

  return NextResponse.json({ updated: result.count });
}
