import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getStorefrontFeatures } from "@/lib/storefront-tier";
import { requireApiRole } from "@/lib/account-access";

const schema = z.object({
  code: z.string().min(3).max(20).regex(/^[A-Za-z0-9]+$/),
  discountPercent: z.number().int().min(1).max(90),
  maxUses: z.number().int().positive().optional().nullable(),
  expiresAt: z.string().datetime().optional().nullable()
});

async function getActivePlanName(userId: string) {
  const subscription = await prisma.subscription.findFirst({
    where: { userId, status: "ACTIVE" },
    include: { plan: true },
    orderBy: { startedAt: "desc" }
  });
  return subscription?.plan.name;
}

export async function GET() {
  const access = await requireApiRole("SELLER");
  if (!("userId" in access)) return access;
  const { userId } = access;

  const codes = await prisma.promoCode.findMany({ where: { sellerId: userId }, orderBy: { createdAt: "desc" } });
  return NextResponse.json(codes);
}

export async function POST(req: NextRequest) {
  const access = await requireApiRole("SELLER");
  if (!("userId" in access)) return access;
  const { userId } = access;

  const planName = await getActivePlanName(userId);
  if (!getStorefrontFeatures(planName).promoCodes) {
    return NextResponse.json({ error: "Promo codes require the Premium plan." }, { status: 403 });
  }

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  try {
    const code = await prisma.promoCode.create({
      data: {
        sellerId: userId,
        code: parsed.data.code.toUpperCase(),
        discountPercent: parsed.data.discountPercent,
        maxUses: parsed.data.maxUses ?? null,
        expiresAt: parsed.data.expiresAt ? new Date(parsed.data.expiresAt) : null
      }
    });
    return NextResponse.json(code, { status: 201 });
  } catch {
    return NextResponse.json({ error: "You already have a code with that name." }, { status: 409 });
  }
}
