import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { initializePayment } from "@/lib/paystack";
import { getPlatformSettings } from "@/lib/settings";
import { checkRateLimit } from "@/lib/rate-limit";
import { calculateOrderTotals, type CartLine } from "@/lib/order-pricing";
import { notify } from "@/lib/email";
import { requireApiRole } from "@/lib/account-access";

const checkoutSchema = z.object({
  deliveryAddress: z.string().min(5),
  items: z.array(z.object({ listingId: z.string(), quantity: z.number().int().positive(), offerId: z.string().optional() })).min(1),
  promoCode: z.string().optional(),
  giftCardCode: z.string().optional(),
  paymentPlan: z.enum(["FULL", "DEPOSIT_BALANCE"]).default("FULL"),
  deliveryMethod: z.enum(["HOME", "PICKUP"]).default("HOME"),
  pickupPointId: z.string().optional()
});

class GiftCardBalanceChangedError extends Error {}

export async function POST(req: NextRequest) {
  const access = await requireApiRole("BUYER");
  if (!("userId" in access)) return access;
  const { userId: buyerId } = access;
  const buyer = await prisma.user.findUniqueOrThrow({
    where: { id: buyerId },
    select: { email: true }
  });

  // Prevents someone scripting repeated checkout attempts to probe promo codes or
  // spam order-creation (each one hits Paystack's API and creates a DB row).
  const allowed = await checkRateLimit(`checkout:${buyerId}`, 20, 60 * 60);
  if (!allowed) {
    return NextResponse.json({ error: "Too many checkout attempts. Please wait a while and try again." }, { status: 429 });
  }

  const body = await req.json();
  const parsed = checkoutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { deliveryAddress, items, promoCode, giftCardCode, paymentPlan, deliveryMethod, pickupPointId } = parsed.data;

  const listings = await prisma.listing.findMany({
    where: { id: { in: items.map((i) => i.listingId) }, status: "ACTIVE" }
  });

  if (listings.length !== items.length) {
    return NextResponse.json({ error: "One or more items are no longer available." }, { status: 409 });
  }

  // An item bought via an accepted offer checks out at the negotiated price, not the
  // listed price — validated fresh here rather than trusting a client-supplied amount.
  // Otherwise, discounts apply in this priority order: a complete bundle set present in
  // the cart, then an unlocked group buy the buyer joined, then an active flash sale.
  // These don't stack with each other — each listing gets whichever ONE applies, checked
  // in that order.
  const now = new Date();
  const listingIds = items.map((i) => i.listingId);

  const [flashSaleEntries, sellerBundles, unlockedGroupBuys] = await Promise.all([
    prisma.flashSaleListing.findMany({
      where: { listingId: { in: listingIds }, flashSale: { isActive: true, startsAt: { lte: now }, endsAt: { gte: now } } }
    }),
    prisma.bundle.findMany({
      where: { isActive: true, sellerId: { in: [...new Set(listings.map((l) => l.sellerId))] } },
      include: { listings: true }
    }),
    prisma.groupBuy.findMany({
      where: { listingId: { in: listingIds }, status: "UNLOCKED" },
      include: { participants: { where: { buyerId } } }
    })
  ]);

  const flashDiscountByListing = new Map(flashSaleEntries.map((e) => [e.listingId, e.discountPercent]));

  // A bundle only applies if every one of its listings is actually present in this cart.
  const bundleDiscountByListing = new Map<string, number>();
  for (const bundle of sellerBundles) {
    const bundleListingIds = bundle.listings.map((bl) => bl.listingId);
    const complete = bundleListingIds.every((id) => listingIds.includes(id));
    if (complete) {
      for (const id of bundleListingIds) bundleDiscountByListing.set(id, bundle.discountPercent);
    }
  }

  const groupBuyDiscountByListing = new Map(
    unlockedGroupBuys.filter((gb) => gb.participants.length > 0).map((gb) => [gb.listingId, gb.discountPercent])
  );

  const effectivePriceByListing = new Map<string, number>();
  for (const item of items) {
    const listing = listings.find((l) => l.id === item.listingId)!;
    if (item.offerId) {
      const offer = await prisma.offer.findUnique({ where: { id: item.offerId } });
      if (
        !offer ||
        offer.listingId !== item.listingId ||
        offer.buyerId !== buyerId ||
        offer.status !== "ACCEPTED" ||
        offer.redeemedAt
      ) {
        return NextResponse.json({ error: "That accepted offer isn't valid for checkout." }, { status: 400 });
      }
      effectivePriceByListing.set(item.listingId, offer.offerAmountKobo);
      continue;
    }

    const discount =
      bundleDiscountByListing.get(item.listingId) ??
      groupBuyDiscountByListing.get(item.listingId) ??
      flashDiscountByListing.get(item.listingId);

    effectivePriceByListing.set(
      item.listingId,
      discount ? Math.round(listing.priceKobo * (1 - discount / 100)) : listing.priceKobo
    );
  }

  const cartLines: CartLine[] = items.map((item) => {
    const listing = listings.find((l) => l.id === item.listingId)!;
    return { priceKobo: effectivePriceByListing.get(item.listingId)!, quantity: item.quantity, sellerId: listing.sellerId };
  });

  // A promo code is scoped to one seller — it only discounts that seller's items in the cart,
  // not the whole order, which matters once carts can span multiple sellers.
  let promo: { id: string; sellerId: string; discountPercent: number } | null = null;

  if (promoCode) {
    const sellerIds = [...new Set(listings.map((l) => l.sellerId))];
    const foundPromo = await prisma.promoCode.findFirst({
      where: { code: promoCode.toUpperCase(), sellerId: { in: sellerIds }, isActive: true }
    });

    if (!foundPromo) {
      return NextResponse.json({ error: "That promo code isn't valid." }, { status: 400 });
    }
    if (foundPromo.expiresAt && foundPromo.expiresAt < new Date()) {
      return NextResponse.json({ error: "That promo code has expired." }, { status: 400 });
    }
    if (foundPromo.maxUses && foundPromo.usedCount >= foundPromo.maxUses) {
      return NextResponse.json({ error: "That promo code has reached its usage limit." }, { status: 400 });
    }

    promo = { id: foundPromo.id, sellerId: foundPromo.sellerId, discountPercent: foundPromo.discountPercent };
  }

  if (deliveryMethod === "PICKUP") {
    if (!pickupPointId) {
      return NextResponse.json({ error: "Choose a pickup point." }, { status: 400 });
    }
    const pickupPoint = await prisma.pickupPoint.findUnique({ where: { id: pickupPointId } });
    if (!pickupPoint || !pickupPoint.isActive) {
      return NextResponse.json({ error: "That pickup point isn't available." }, { status: 400 });
    }
  }

  // Installment checkout is intentionally narrow in scope: exactly one listing, quantity
  // one, and the seller must have opted that specific listing into it. Multi-item or
  // multi-seller deposit/balance splits would multiply the edge cases (partial shipment,
  // partial disputes, partial refunds) well beyond what's worth supporting in v1.
  if (paymentPlan === "DEPOSIT_BALANCE") {
    if (items.length !== 1 || items[0].quantity !== 1) {
      return NextResponse.json({ error: "Installment payment is only available for a single item." }, { status: 400 });
    }
    const listing = listings[0];
    if (!listing.allowInstallments || !listing.depositPercent) {
      return NextResponse.json({ error: "This item doesn't support installment payment." }, { status: 400 });
    }
    if (giftCardCode) {
      return NextResponse.json({ error: "Gift cards can't be combined with installment payment." }, { status: 400 });
    }
  }

  let giftCard: { id: string; balanceKobo: number } | null = null;
  if (giftCardCode) {
    const found = await prisma.giftCard.findUnique({ where: { code: giftCardCode.trim().toUpperCase() } });
    if (!found || !found.isPaid) return NextResponse.json({ error: "That gift card code isn't valid." }, { status: 400 });
    if (found.expiresAt && found.expiresAt < new Date()) {
      return NextResponse.json({ error: "That gift card has expired." }, { status: 400 });
    }
    if (found.balanceKobo <= 0) return NextResponse.json({ error: "That gift card has no remaining balance." }, { status: 400 });
    giftCard = { id: found.id, balanceKobo: found.balanceKobo };
  }

  const { commissionRate } = await getPlatformSettings();
  const { discountKobo, totalKobo, commissionKobo } = calculateOrderTotals({
    lines: cartLines,
    commissionRate,
    promo: promo ? { sellerId: promo.sellerId, discountPercent: promo.discountPercent } : null
  });
  const appliedPromoCodeId = promo?.id ?? null;

  const redeemAmountKobo = giftCard ? Math.min(giftCard.balanceKobo, totalKobo) : 0;
  let order: { id: string };
  try {
    order = await prisma.$transaction(async (tx) => {
      const createdOrder = await tx.order.create({
        data: {
          buyerId,
          totalKobo,
          commissionKobo,
          discountKobo,
          appliedPromoCodeId,
          deliveryAddress,
          deliveryMethod,
          pickupPointId: deliveryMethod === "PICKUP" ? pickupPointId : null,
          paymentPlan,
          items: {
            create: items.map((item) => {
              const listing = listings.find((l) => l.id === item.listingId)!;
              return {
                listingId: listing.id,
                quantity: item.quantity,
                priceKobo: effectivePriceByListing.get(item.listingId)!
              };
            })
          }
        }
      });

      if (giftCard) {
        const now = new Date();
        const debit = await tx.giftCard.updateMany({
          where: {
            id: giftCard.id,
            isPaid: true,
            balanceKobo: { gte: redeemAmountKobo },
            OR: [{ expiresAt: null }, { expiresAt: { gt: now } }]
          },
          data: { balanceKobo: { decrement: redeemAmountKobo } }
        });
        if (debit.count !== 1) throw new GiftCardBalanceChangedError();

        await tx.giftCardRedemption.create({
          data: { giftCardId: giftCard.id, orderId: createdOrder.id, amountKobo: redeemAmountKobo, redeemedById: buyerId }
        });
      }

      return createdOrder;
    });
  } catch (error) {
    if (error instanceof GiftCardBalanceChangedError) {
      return NextResponse.json({ error: "That gift card balance has changed. Please try again." }, { status: 409 });
    }
    throw error;
  }

  const offerIds = items.map((i) => i.offerId).filter((v): v is string => Boolean(v));
  if (offerIds.length > 0) {
    await prisma.offer.updateMany({ where: { id: { in: offerIds } }, data: { redeemedAt: new Date() } });
  }

  if (appliedPromoCodeId) {
    await prisma.promoCode.update({ where: { id: appliedPromoCodeId }, data: { usedCount: { increment: 1 } } });
  }

  // Installment path: only charge the deposit now. The balance is requested by the
  // seller later (once they're ready to fulfill) via a separate payment link.
  if (paymentPlan === "DEPOSIT_BALANCE") {
    const listing = listings[0];
    const depositKobo = Math.round(totalKobo * (listing.depositPercent! / 100));
    const balanceKobo = totalKobo - depositKobo;
    const depositRef = `deposit_${order.id}_${Date.now()}`;

    await prisma.orderInstallment.createMany({
      data: [
        { orderId: order.id, kind: "DEPOSIT", amountKobo: depositKobo, paystackRef: depositRef },
        { orderId: order.id, kind: "BALANCE", amountKobo: balanceKobo }
      ]
    });

    const payment = await initializePayment({
      email: buyer.email,
      amountKobo: depositKobo,
      reference: depositRef,
      callbackUrl: `${process.env.NEXTAUTH_URL}/orders/${order.id}`
    });

    return NextResponse.json({ orderId: order.id, authorizationUrl: payment.data.authorization_url });
  }

  const reference = `order_${order.id}_${Date.now()}`;

  // A gift card reduces what's actually charged via Paystack right now — the money for
  // that portion was already collected from whoever originally bought the gift card, so
  // the platform's Paystack balance already covers it; no new charge is needed for that part.
  const amountToChargeKobo = totalKobo - redeemAmountKobo;

  // Escrow always holds the FULL order value (what the seller is owed), even though only
  // part of it may have come through Paystack just now — the gift-card portion was already
  // paid into the platform's balance when that gift card was originally purchased.
  if (amountToChargeKobo === 0) {
    // The gift card covered everything — no Paystack charge needed, so confirm the order
    // immediately instead of waiting for a webhook that will never fire.
    await prisma.escrowTransaction.create({
      data: {
        orderId: order.id,
        paystackRef: `giftcard-only_${order.id}`,
        amountKobo: totalKobo,
        status: "HELD",
        autoReleaseAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
      }
    });
    await prisma.order.update({ where: { id: order.id }, data: { status: "PAID_IN_ESCROW" } });

    const orderItems = await prisma.orderItem.findMany({
      where: { orderId: order.id },
      include: { listing: { include: { seller: { select: { email: true, phone: true } } } } }
    });
    const notifiedSellers = new Set<string>();
    for (const item of orderItems) {
      await prisma.listing.update({ where: { id: item.listingId }, data: { quantity: { decrement: item.quantity } } });
      const seller = item.listing.seller;
      if (!notifiedSellers.has(seller.email)) {
        notifiedSellers.add(seller.email);
        notify.orderPaidToSeller(seller.email, order.id).catch(() => {});
      }
    }

    return NextResponse.json({ orderId: order.id, authorizationUrl: `${process.env.NEXTAUTH_URL}/orders/${order.id}` });
  }

  const payment = await initializePayment({
    email: buyer.email,
    amountKobo: amountToChargeKobo,
    reference,
    callbackUrl: `${process.env.NEXTAUTH_URL}/orders/${order.id}`
  });

  // Escrow row is created now, in HELD state, once payment is confirmed via webhook below.
  await prisma.escrowTransaction.create({
    data: {
      orderId: order.id,
      paystackRef: reference,
      amountKobo: totalKobo,
      autoReleaseAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // auto-release after 7 days if buyer doesn't respond
    }
  });

  return NextResponse.json({
    orderId: order.id,
    authorizationUrl: payment.data.authorization_url
  });
}
