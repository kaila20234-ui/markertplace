import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/account-access";

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await requireApiRole("BUYER");
  if (!("userId" in access)) return access;
  const { userId } = access;

  const search = await prisma.savedSearch.findUnique({ where: { id } });
  if (!search || search.userId !== userId) return NextResponse.json({ error: "Not found." }, { status: 404 });

  await prisma.savedSearch.delete({ where: { id } });
  return NextResponse.json({ deleted: true });
}
