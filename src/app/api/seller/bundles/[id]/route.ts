import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/account-access";

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await requireApiRole("SELLER");
  if (!("userId" in access)) return access;
  const { userId } = access;

  const bundle = await prisma.bundle.findUnique({ where: { id } });
  if (!bundle || bundle.sellerId !== userId) return NextResponse.json({ error: "Not found." }, { status: 404 });

  await prisma.bundle.update({ where: { id }, data: { isActive: false } });
  return NextResponse.json({ deactivated: true });
}
