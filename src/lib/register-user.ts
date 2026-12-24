import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import type { AccountRole } from "@/lib/account-access";

const signUpSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Enter a valid email").transform((email) => email.trim().toLowerCase()),
  password: z.string().min(8, "Password must be at least 8 characters"),
  phone: z.string().optional(),
  location: z.string().optional(),
  referralCode: z.string().optional(),
  acceptedTerms: z.literal(true, { errorMap: () => ({ message: "You must accept the Terms of Service." }) })
});

const REFERRAL_BONUS_SLOTS = 2;

export async function registerUser(req: NextRequest, role: AccountRole) {
  const ip = getClientIp(req);
  const allowed = await checkRateLimit(`signup:${ip}`, 5, 60 * 60);
  if (!allowed) {
    return NextResponse.json({ error: "Too many accounts created from this network. Try again later." }, { status: 429 });
  }

  const body = await req.json();
  const parsed = signUpSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { name, email, password, phone, location, referralCode } = parsed.data;
  const existing = await prisma.user.findFirst({
    where: { email: { equals: email, mode: "insensitive" } },
    select: { id: true }
  });
  if (existing) {
    return NextResponse.json({ error: "That email's already registered." }, { status: 409 });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  let referrer = null;
  if (referralCode) {
    referrer = await prisma.user.findUnique({ where: { referralCode } });
  }

  const earnsSellerSlots = role === "SELLER" && referrer?.role === "SELLER";
  const user = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      phone,
      location,
      role,
      referredById: referrer?.id,
      bonusListingSlots: earnsSellerSlots ? REFERRAL_BONUS_SLOTS : 0,
      acceptedTermsAt: new Date()
    }
  });

  if (earnsSellerSlots && referrer) {
    await prisma.user.update({
      where: { id: referrer.id },
      data: { bonusListingSlots: { increment: REFERRAL_BONUS_SLOTS } }
    });
  }

  if (role === "SELLER") {
    const freePlan = await prisma.plan.findUnique({ where: { name: "Free" } });
    if (freePlan) {
      await prisma.subscription.create({
        data: {
          userId: user.id,
          planId: freePlan.id,
          currentPeriodEnd: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000)
        }
      });
    }
  }

  return NextResponse.json({ id: user.id, name: user.name, email: user.email }, { status: 201 });
}
