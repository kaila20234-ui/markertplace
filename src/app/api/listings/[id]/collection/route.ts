import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/account-access";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await requireApiRole("SELLER");
  if (!("userId" in access)) return access;
  const { userId } = access;

  const listing = await prisma.listing.findUnique({ where: { id } });
  if (!listing || listing.sellerId !== userId) {
    return NextResponse.json({ error: "Listing not found." }, { status: 404 });
  }

  const { collectionId } = await req.json(); // null clears the assignment

  if (collectionId) {
    const collection = await prisma.storefrontCollection.findUnique({ where: { id: collectionId } });
    if (!collection || collection.sellerId !== userId) {
      return NextResponse.json({ error: "Collection not found." }, { status: 404 });
    }
  }

  const updated = await prisma.listing.update({ where: { id }, data: { collectionId: collectionId ?? null } });
  return NextResponse.json(updated);
}
