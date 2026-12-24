import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/account-access";

export async function GET() {
  const access = await requireApiRole("SELLER");
  if (!("userId" in access)) return access;
  const { userId } = access;

  const bundles = await prisma.bundle.findMany({
    where: { sellerId: userId },
    include: { listings: { include: { listing: { select: { id: true, title: true } } } } },
    orderBy: { createdAt: "desc" }
  });
  return NextResponse.json(bundles);
}

const schema = z.object({
  name: z.string().min(3),
  discountPercent: z.number().int().min(5).max(50),
  listingIds: z.array(z.string()).min(2, "A bundle needs at least 2 items")
});

export async function POST(req: NextRequest) {
  const access = await requireApiRole("SELLER");
  if (!("userId" in access)) return access;
  const { userId } = access;

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const ownedCount = await prisma.listing.count({
    where: { id: { in: parsed.data.listingIds }, sellerId: userId }
  });
  if (ownedCount !== parsed.data.listingIds.length) {
    return NextResponse.json({ error: "You can only bundle your own listings." }, { status: 403 });
  }

  const bundle = await prisma.bundle.create({
    data: {
      sellerId: userId,
      name: parsed.data.name,
      discountPercent: parsed.data.discountPercent,
      listings: { create: parsed.data.listingIds.map((listingId) => ({ listingId })) }
    },
    include: { listings: true }
  });

  return NextResponse.json(bundle, { status: 201 });
}
