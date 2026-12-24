import { prisma } from "@/lib/prisma";
import { initiateTransfer } from "@/lib/paystack";
import { notify } from "@/lib/email";
import { smsNotify } from "@/lib/sms";
import { calculateSellerPayouts, type CartLine } from "@/lib/order-pricing";

// Pays each seller in an order their share, minus a proportional cut of the platform
// commission, and marks the order/escrow as released. Used both when a buyer explicitly
// confirms delivery and by the auto-release cron for orders nobody confirmed in time.
export async function releaseEscrowForOrder(orderId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      items: { include: { listing: { include: { seller: { include: { payoutAccount: true } } } } } },
      appliedPromoCode: { select: { sellerId: true } }
    }
  });
  if (!order) throw new Error("Order not found");

  const sellerInfo = new Map<
    string,
    { payoutAccount: { recipientCode: string | null } | null; sellerEmail: string; sellerPhone: string | null }
  >();
  const cartLines: CartLine[] = order.items.map((item) => {
    if (!sellerInfo.has(item.listing.sellerId)) {
      sellerInfo.set(item.listing.sellerId, {
        payoutAccount: item.listing.seller.payoutAccount,
        sellerEmail: item.listing.seller.email,
        sellerPhone: item.listing.seller.phone
      });
    }
    return { priceKobo: item.priceKobo, quantity: item.quantity, sellerId: item.listing.sellerId };
  });

  const commissionRate = order.commissionKobo / order.totalKobo;
  const payouts = calculateSellerPayouts(
    cartLines,
    commissionRate,
    order.appliedPromoCode ? { sellerId: order.appliedPromoCode.sellerId, discountKobo: order.discountKobo } : null
  );

  const transferResults: { sellerId: string; status: string }[] = [];

  for (const [sellerId, sellerShareKobo] of payouts.entries()) {
    const seller = sellerInfo.get(sellerId)!;
    if (!seller.payoutAccount?.recipientCode) {
      transferResults.push({ sellerId, status: "skipped_no_payout_account" });
      continue;
    }
    try {
      await initiateTransfer({
        amountKobo: sellerShareKobo,
        recipientCode: seller.payoutAccount.recipientCode,
        reason: `Escrow release for order ${order.id}`
      });
      transferResults.push({ sellerId, status: "transferred" });
      notify.escrowReleasedToSeller(seller.sellerEmail, order.id).catch(() => {});
      if (seller.sellerPhone) smsNotify.escrowReleasedToSeller(seller.sellerPhone, order.id).catch(() => {});
    } catch {
      transferResults.push({ sellerId, status: "transfer_failed" });
    }
  }

  await prisma.$transaction([
    prisma.order.update({ where: { id: order.id }, data: { status: "RELEASED" } }),
    prisma.escrowTransaction.update({
      where: { orderId: order.id },
      data: { status: "RELEASED", releasedAt: new Date() }
    })
  ]);

  return transferResults;
}
