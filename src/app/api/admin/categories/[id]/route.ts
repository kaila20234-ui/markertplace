import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getServerSession(authOptions);
  if (!session?.user || !(session.user as any).isAdmin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const listingCount = await prisma.listing.count({ where: { categoryId: id } });
  if (listingCount > 0) {
    return NextResponse.json({ error: "Move or remove this category's listings first." }, { status: 409 });
  }

  await prisma.category.delete({ where: { id } });
  return NextResponse.json({ deleted: true });
}
