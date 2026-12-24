import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user || !(session.user as any).isAdmin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const sales = await prisma.flashSale.findMany({
    include: { listings: { include: { listing: { select: { title: true } } } } },
    orderBy: { startsAt: "desc" }
  });
  return NextResponse.json(sales);
}

const schema = z.object({
  title: z.string().min(3),
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime(),
  listings: z.array(z.object({ listingId: z.string(), discountPercent: z.number().int().min(5).max(80) })).min(1)
});

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user || !(session.user as any).isAdmin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  if (new Date(parsed.data.endsAt) <= new Date(parsed.data.startsAt)) {
    return NextResponse.json({ error: "End time must be after start time." }, { status: 400 });
  }

  const sale = await prisma.flashSale.create({
    data: {
      title: parsed.data.title,
      startsAt: new Date(parsed.data.startsAt),
      endsAt: new Date(parsed.data.endsAt),
      listings: {
        create: parsed.data.listings.map((l) => ({ listingId: l.listingId, discountPercent: l.discountPercent }))
      }
    },
    include: { listings: true }
  });

  return NextResponse.json(sale, { status: 201 });
}
