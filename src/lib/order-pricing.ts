export type CartLine = { priceKobo: number; quantity: number; sellerId: string };

export function calculateGrossTotal(lines: CartLine[]): number {
  return lines.reduce((sum, line) => sum + line.priceKobo * line.quantity, 0);
}

// A promo code only discounts the lines belonging to the seller it's scoped to —
// this matters once a cart can span multiple sellers.
export function calculatePromoDiscount(lines: CartLine[], promoSellerId: string, discountPercent: number): number {
  const eligibleKobo = lines
    .filter((line) => line.sellerId === promoSellerId)
    .reduce((sum, line) => sum + line.priceKobo * line.quantity, 0);
  return Math.round(eligibleKobo * (discountPercent / 100));
}

export function calculateCommission(totalKobo: number, commissionRate: number): number {
  return Math.round(totalKobo * commissionRate);
}

export function calculateOrderTotals(params: {
  lines: CartLine[];
  commissionRate: number;
  promo?: { sellerId: string; discountPercent: number } | null;
}) {
  const grossTotalKobo = calculateGrossTotal(params.lines);
  const discountKobo = params.promo
    ? calculatePromoDiscount(params.lines, params.promo.sellerId, params.promo.discountPercent)
    : 0;
  const totalKobo = grossTotalKobo - discountKobo;
  const commissionKobo = calculateCommission(totalKobo, params.commissionRate);

  return { grossTotalKobo, discountKobo, totalKobo, commissionKobo };
}

// Splits a released order's total among its sellers, proportional to what each
// contributed, minus their share of the platform commission. If a discount was applied
// (always scoped to one seller's promo code), that seller's payout is reduced by the
// discount amount first — they're the one running the promotion, so they're the one
// who absorbs its cost, not the platform.
export function calculateSellerPayouts(
  lines: CartLine[],
  commissionRate: number,
  discount?: { sellerId: string; discountKobo: number } | null
): Map<string, number> {
  const bySeller = new Map<string, number>();
  for (const line of lines) {
    const lineTotal = line.priceKobo * line.quantity;
    bySeller.set(line.sellerId, (bySeller.get(line.sellerId) ?? 0) + lineTotal);
  }

  if (discount && discount.discountKobo > 0) {
    const existing = bySeller.get(discount.sellerId);
    if (existing !== undefined) {
      bySeller.set(discount.sellerId, Math.max(0, existing - discount.discountKobo));
    }
  }

  const payouts = new Map<string, number>();
  for (const [sellerId, totalKobo] of bySeller.entries()) {
    payouts.set(sellerId, Math.round(totalKobo * (1 - commissionRate)));
  }
  return payouts;
}
