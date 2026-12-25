import { NextRequest, NextResponse } from "next/server";
import { isValidPaystackSignature } from "@/lib/paystack";
import { prisma } from "@/lib/prisma";
import { escapeHtml, notify, sendEmail } from "@/lib/email";
import { smsNotify } from "@/lib/sms";

// Paystack calls this URL directly whenever a payment event happens.
// This is the source of truth for "did the money actually arrive" —
// never trust the frontend redirect alone for that.
export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const signature = req.headers.get("x-paystack-signature");

  if (!isValidPaystackSignature(rawBody, signature)) {
    return NextResponse.json({ error: "Invalid signature." }, { status: 401 });
  }

  const event = JSON.parse(rawBody);

  if (event.event === "charge.success") {
    const reference = event.data.reference as string;

    if (reference.startsWith("sub_")) {
      // Activate immediately from the first successful charge — subscription.create below
      // will arrive shortly after and fill in the real Paystack subscription code and
      // accurate renewal date, but the seller shouldn't have to wait for that to get access.
      const [, planId, userId] = reference.split("_");
      await prisma.subscription.updateMany({ where: { userId, status: "ACTIVE" }, data: { status: "CANCELED" } });
      await prisma.subscription.create({
        data: { userId, planId, currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) }
      });
      return NextResponse.json({ received: true });
    }

    if (reference.startsWith("deposit_") || reference.startsWith("balance_")) {
      await handleInstallmentPayment(reference);
      return NextResponse.json({ received: true });
    }

    if (reference.startsWith("giftcard_")) {
      const giftCard = await prisma.giftCard.update({
        where: { paystackRef: reference },
        data: { isPaid: true },
        include: { purchasedBy: { select: { name: true, email: true } } }
      });
      const recipientEmail = giftCard.recipientEmail || giftCard.purchasedBy?.email;
      const isGift = Boolean(giftCard.recipientEmail && giftCard.recipientEmail !== giftCard.purchasedBy?.email);
      if (recipientEmail) {
        sendEmail({
          to: recipientEmail,
          subject: isGift ? `${giftCard.purchasedBy?.name} sent you a gift card!` : "Your gift card is ready",
          html: `<p>Gift card code: <strong>${escapeHtml(giftCard.code)}</strong></p><p>Value: ${(giftCard.balanceKobo / 100).toLocaleString()}</p><p>Use it at checkout on Marketplace.</p>`
        }).catch(() => {});
      }
      return NextResponse.json({ received: true });
    }

    const escrow = await prisma.escrowTransaction.findUnique({ where: { paystackRef: reference } });
    if (escrow && escrow.status === "HELD") {
      await prisma.order.update({
        where: { id: escrow.orderId },
        data: { status: "PAID_IN_ESCROW" }
      });
      // Reduce stock for each purchased listing, and notify each unique seller involved.
      const items = await prisma.orderItem.findMany({
        where: { orderId: escrow.orderId },
        include: { listing: { include: { seller: { select: { email: true, phone: true } } } } }
      });
      const notifiedSellers = new Set<string>();
      for (const item of items) {
        await prisma.listing.update({
          where: { id: item.listingId },
          data: { quantity: { decrement: item.quantity } }
        });
        const seller = item.listing.seller;
        if (!notifiedSellers.has(seller.email)) {
          notifiedSellers.add(seller.email);
          notify.orderPaidToSeller(seller.email, escrow.orderId).catch(() => {});
          if (seller.phone) smsNotify.orderPaidToSeller(seller.phone, escrow.orderId).catch(() => {});
        }
      }
    }
  }

  // Fired shortly after the first charge.success on a plan-linked payment — this is where
  // we learn the real Paystack subscription code, so future renewals can be tracked and
  // the subscription can be cancelled later if needed.
  if (event.event === "subscription.create") {
    const planCode = event.data?.plan?.plan_code as string | undefined;
    const customerEmail = event.data?.customer?.email as string | undefined;
    const subscriptionCode = event.data?.subscription_code as string | undefined;
    const emailToken = event.data?.email_token as string | undefined;
    const nextPaymentDate = event.data?.next_payment_date as string | undefined;

    if (planCode && customerEmail && subscriptionCode) {
      const [plan, user] = await Promise.all([
        prisma.plan.findFirst({ where: { paystackPlanCode: planCode } }),
        prisma.user.findUnique({ where: { email: customerEmail } })
      ]);
      if (plan && user) {
        const existing = await prisma.subscription.findFirst({
          where: { userId: user.id, planId: plan.id, status: "ACTIVE" },
          orderBy: { startedAt: "desc" }
        });
        if (existing) {
          await prisma.subscription.update({
            where: { id: existing.id },
            data: {
              paystackSubscriptionCode: subscriptionCode,
              paystackEmailToken: emailToken,
              currentPeriodEnd: nextPaymentDate ? new Date(nextPaymentDate) : existing.currentPeriodEnd
            }
          });
        }
      }
    }
  }

  // Fired when a subscription is cancelled (by the seller, an admin, or after too many
  // failed renewal attempts). We stop treating them as subscribed to that paid plan.
  if (event.event === "subscription.disable" || event.event === "subscription.not_renew") {
    const subscriptionCode = event.data?.subscription_code as string | undefined;
    if (subscriptionCode) {
      await prisma.subscription.updateMany({
        where: { paystackSubscriptionCode: subscriptionCode },
        data: { status: "CANCELED" }
      });
    }
  }

  // A renewal charge failed — flag it so the seller can be prompted to update payment
  // details, rather than silently losing their plan benefits on the next check.
  if (event.event === "invoice.payment_failed") {
    const subscriptionCode = event.data?.subscription?.subscription_code as string | undefined;
    if (subscriptionCode) {
      await prisma.subscription.updateMany({
        where: { paystackSubscriptionCode: subscriptionCode },
        data: { status: "PAST_DUE" }
      });
    }
  }

  return NextResponse.json({ received: true });
}

// Handles both halves of an installment order. A deposit payment moves the order to
// PARTIALLY_PAID and opens escrow for just that amount. A balance payment (triggered by
// the seller requesting it once they're ready to fulfill) tops escrow up to the full
// total and moves the order into the normal PAID_IN_ESCROW flow from there.
async function handleInstallmentPayment(reference: string) {
  const installment = await prisma.orderInstallment.findUnique({
    where: { paystackRef: reference },
    include: { order: true }
  });
  if (!installment || installment.status === "PAID") return;

  await prisma.orderInstallment.update({ where: { id: installment.id }, data: { status: "PAID", paidAt: new Date() } });

  if (installment.kind === "DEPOSIT") {
    await prisma.order.update({ where: { id: installment.orderId }, data: { status: "PARTIALLY_PAID" } });
    await prisma.escrowTransaction.create({
      data: {
        orderId: installment.orderId,
        paystackRef: reference,
        amountKobo: installment.amountKobo,
        // Far in the future rather than the usual 7 days — this escrow only covers the
        // deposit, and shouldn't be eligible for auto-release until the balance is paid
        // and the order reaches its normal PAID_IN_ESCROW state.
        autoReleaseAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000)
      }
    });
    return;
  }

  // BALANCE paid — top up escrow to the full order total and move into the normal flow.
  const items = await prisma.orderItem.findMany({
    where: { orderId: installment.orderId },
    include: { listing: { include: { seller: { select: { email: true, phone: true } } } } }
  });
  const notifiedSellers = new Set<string>();
  for (const item of items) {
    await prisma.listing.update({ where: { id: item.listingId }, data: { quantity: { decrement: item.quantity } } });
    const seller = item.listing.seller;
    if (!notifiedSellers.has(seller.email)) {
      notifiedSellers.add(seller.email);
      notify.orderPaidToSeller(seller.email, installment.orderId).catch(() => {});
      if (seller.phone) smsNotify.orderPaidToSeller(seller.phone, installment.orderId).catch(() => {});
    }
  }

  await prisma.order.update({ where: { id: installment.orderId }, data: { status: "PAID_IN_ESCROW" } });
  await prisma.escrowTransaction.update({
    where: { orderId: installment.orderId },
    data: {
      amountKobo: installment.order.totalKobo,
      autoReleaseAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    }
  });
}
