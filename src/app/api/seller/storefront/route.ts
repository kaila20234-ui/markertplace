import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getStorefrontFeatures } from "@/lib/storefront-tier";
import { generateVerificationToken } from "@/lib/domain-verification";
import { requireApiRole } from "@/lib/account-access";

async function getActivePlanName(userId: string) {
  const subscription = await prisma.subscription.findFirst({
    where: { userId, status: "ACTIVE" },
    include: { plan: true },
    orderBy: { startedAt: "desc" }
  });
  return subscription?.plan.name;
}

const schema = z.object({
  storeBannerUrl: z.string().url().optional().nullable(),
  storeBannerVideoUrl: z.string().url().optional().nullable(),
  accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional().nullable(),
  storyText: z.string().max(600).optional().nullable(),
  storyImageUrl: z.string().url().optional().nullable(),
  customHandle: z.string().min(3).max(30).regex(/^[a-z0-9-]+$/).optional().nullable(),
  layoutStyle: z.enum(["grid", "magazine"]).optional(),
  announcementText: z.string().max(140).optional().nullable(),
  announcementActive: z.boolean().optional(),
  customDomain: z.string().min(4).optional().nullable()
});

export async function GET() {
  const access = await requireApiRole("SELLER");
  if (!("userId" in access)) return access;
  const { userId } = access;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      storeBannerUrl: true,
      storeBannerVideoUrl: true,
      accentColor: true,
      storyText: true,
      storyImageUrl: true,
      customHandle: true,
      layoutStyle: true,
      announcementText: true,
      announcementActive: true,
      customDomain: true,
      customDomainVerified: true,
      customDomainVerificationToken: true
    }
  });

  const planName = await getActivePlanName(userId);
  return NextResponse.json({ ...user, features: getStorefrontFeatures(planName) });
}

export async function PATCH(req: NextRequest) {
  const access = await requireApiRole("SELLER");
  if (!("userId" in access)) return access;
  const { userId } = access;

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const planName = await getActivePlanName(userId);
  const features = getStorefrontFeatures(planName);
  const data = parsed.data;

  // Server-side enforcement — never trust the client to only send what its plan allows.
  if ((data.storeBannerUrl || data.accentColor || data.storyText || data.storyImageUrl) && !features.customBanner) {
    return NextResponse.json({ error: "Upgrade to Basic or higher to customize your storefront." }, { status: 403 });
  }
  if (data.storeBannerVideoUrl && !features.videoBanner) {
    return NextResponse.json({ error: "Video banners require the Pro plan or higher." }, { status: 403 });
  }
  if (data.customHandle && !features.customHandle) {
    return NextResponse.json({ error: "A custom store URL requires the Pro plan or higher." }, { status: 403 });
  }
  if ((data.announcementText || data.announcementActive) && !features.announcementBanner) {
    return NextResponse.json({ error: "Announcement banners require the Pro plan or higher." }, { status: 403 });
  }
  if (data.customDomain && !features.customDomain) {
    return NextResponse.json({ error: "Custom domains require the Premium plan." }, { status: 403 });
  }

  if (data.customHandle) {
    const existing = await prisma.user.findUnique({ where: { customHandle: data.customHandle } });
    if (existing && existing.id !== userId) {
      return NextResponse.json({ error: "That store URL is already taken." }, { status: 409 });
    }
  }
  if (data.customDomain) {
    const existing = await prisma.user.findUnique({ where: { customDomain: data.customDomain } });
    if (existing && existing.id !== userId) {
      return NextResponse.json({ error: "That domain is already linked to another store." }, { status: 409 });
    }
  }

  const updated = await prisma.user.update({
    where: { id: userId },
    data: {
      ...data,
      // Changing the domain always resets verification — a new domain hasn't proven
      // ownership yet, and reusing an old token would let someone else's DNS record
      // (from before they changed domains) count as proof for a domain they don't own.
      ...(data.customDomain !== undefined && {
        customDomainVerified: false,
        customDomainVerificationToken: data.customDomain ? generateVerificationToken() : null
      })
    }
  });
  return NextResponse.json(updated);
}
