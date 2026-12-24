import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { initializePayment, createPaystackPlan } from "@/lib/paystack";
import { requireApiRole } from "@/lib/account-access";

export async function POST(req: NextRequest) {
  const access = await requireApiRole("SELLER");
  if (!("userId" in access)) return access;

  const { planId } = await req.json();
  let plan = await prisma.plan.findUnique({ where: { id: planId } });
  if (!plan) return NextResponse.json({ error: "Plan not found." }, { status: 404 });

  const { userId } = access;

  // Free plan doesn't need payment — activate it immediately.
  if (plan.priceMonthly === 0) {
    await prisma.subscription.updateMany({ where: { userId, status: "ACTIVE" }, data: { status: "CANCELED" } });
    await prisma.subscription.create({
      data: { userId, planId: plan.id, currentPeriodEnd: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000) }
    });
    return NextResponse.json({ authorizationUrl: "/dashboard/seller/subscription" });
  }

  // Lazily create the Paystack recurring plan the first time anyone subscribes to it,
  // then cache the code so every future subscriber reuses the same plan.
  if (!plan.paystackPlanCode) {
    const paystackPlan = await createPaystackPlan({ name: `${plan.name} (Marketplace)`, amountKobo: plan.priceMonthly });
    plan = await prisma.plan.update({ where: { id: plan.id }, data: { paystackPlanCode: paystackPlan.data.plan_code } });
  }

  // Reference is prefixed "sub_" so the webhook knows to treat this as a subscription
  // payment rather than an order payment. Passing planCode makes Paystack set up real
  // recurring billing automatically once this first charge succeeds.
  const reference = `sub_${planId}_${userId}_${Date.now()}`;

  const payment = await initializePayment({
    email: (await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { email: true } })).email,
    amountKobo: plan.priceMonthly,
    reference,
    callbackUrl: `${process.env.NEXTAUTH_URL}/dashboard/seller/subscription`,
    planCode: plan.paystackPlanCode!
  });

  return NextResponse.json({ authorizationUrl: payment.data.authorization_url });
}
