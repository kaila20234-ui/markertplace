import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getStorefrontFeatures } from "@/lib/storefront-tier";
import { requireApiRole } from "@/lib/account-access";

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

  const collections = await prisma.storefrontCollection.findMany({
    where: { sellerId: userId },
    include: { listings: { select: { id: true, title: true } } },
    orderBy: { position: "asc" }
  });
  return NextResponse.json(collections);
}

export async function POST(req: NextRequest) {
  const access = await requireApiRole("SELLER");
  if (!("userId" in access)) return access;
  const { userId } = access;

  const planName = await getActivePlanName(userId);
  if (!getStorefrontFeatures(planName).collections) {
    return NextResponse.json({ error: "Collections require the Pro plan or higher." }, { status: 403 });
  }

  const { name } = await req.json();
  if (!name || typeof name !== "string" || name.trim().length < 2) {
    return NextResponse.json({ error: "Enter a valid collection name." }, { status: 400 });
  }

  const count = await prisma.storefrontCollection.count({ where: { sellerId: userId } });

  try {
    const collection = await prisma.storefrontCollection.create({
      data: { sellerId: userId, name: name.trim(), position: count }
    });
    return NextResponse.json(collection, { status: 201 });
  } catch {
    return NextResponse.json({ error: "You already have a collection with that name." }, { status: 409 });
  }
}
