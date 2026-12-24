import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/account-access";

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await requireApiRole("SELLER");
  if (!("userId" in access)) return access;
  const { userId } = access;

  const collection = await prisma.storefrontCollection.findUnique({ where: { id } });
  if (!collection || collection.sellerId !== userId) {
    return NextResponse.json({ error: "Collection not found." }, { status: 404 });
  }

  await prisma.listing.updateMany({ where: { collectionId: id }, data: { collectionId: null } });
  await prisma.storefrontCollection.delete({ where: { id } });

  return NextResponse.json({ deleted: true });
}
