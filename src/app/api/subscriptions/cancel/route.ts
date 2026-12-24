import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { disablePaystackSubscription } from "@/lib/paystack";
import { requireApiRole } from "@/lib/account-access";

export async function POST() {
  const access = await requireApiRole("SELLER");
  if (!("userId" in access)) return access;
  const { userId } = access;

  const subscription = await prisma.subscription.findFirst({
    where: { userId, status: "ACTIVE" },
    orderBy: { startedAt: "desc" }
  });
  if (!subscription) return NextResponse.json({ error: "No active subscription." }, { status: 404 });

  if (subscription.paystackSubscriptionCode && subscription.paystackEmailToken) {
    try {
      await disablePaystackSubscription({
        subscriptionCode: subscription.paystackSubscriptionCode,
        emailToken: subscription.paystackEmailToken
      });
    } catch {
      return NextResponse.json({ error: "Couldn't cancel with Paystack. Try again shortly." }, { status: 502 });
    }
  }

  // Let the seller keep their current plan's benefits until the period they already paid
  // for runs out, rather than downgrading them immediately.
  await prisma.subscription.update({ where: { id: subscription.id }, data: { cancelAtPeriodEnd: true } });

  return NextResponse.json({ cancelAtPeriodEnd: true });
}
