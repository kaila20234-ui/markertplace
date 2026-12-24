import { describe, it, expect } from "vitest";
import { calculateOrderTotals, calculateSellerPayouts, calculateGrossTotal } from "./order-pricing";

const sellerA = "seller-a";
const sellerB = "seller-b";

describe("calculateGrossTotal", () => {
  it("sums price × quantity across all lines", () => {
    const total = calculateGrossTotal([
      { priceKobo: 100000, quantity: 2, sellerId: sellerA },
      { priceKobo: 50000, quantity: 1, sellerId: sellerB }
    ]);
    expect(total).toBe(250000);
  });
});

describe("calculateOrderTotals", () => {
  const lines = [
    { priceKobo: 100000, quantity: 2, sellerId: sellerA }, // 200,000 from seller A
    { priceKobo: 50000, quantity: 1, sellerId: sellerB } // 50,000 from seller B
  ];

  it("calculates commission on the full total when there's no promo", () => {
    const result = calculateOrderTotals({ lines, commissionRate: 0.05 });
    expect(result.grossTotalKobo).toBe(250000);
    expect(result.discountKobo).toBe(0);
    expect(result.totalKobo).toBe(250000);
    expect(result.commissionKobo).toBe(12500); // 5% of 250,000
  });

  it("only discounts the promo-issuing seller's portion of the cart", () => {
    const result = calculateOrderTotals({
      lines,
      commissionRate: 0.05,
      promo: { sellerId: sellerA, discountPercent: 10 }
    });
    // Seller A's 200,000 gets 10% off = 20,000 discount. Seller B's 50,000 is untouched.
    expect(result.discountKobo).toBe(20000);
    expect(result.totalKobo).toBe(230000);
    // Commission is charged on the post-discount total, not the gross total.
    expect(result.commissionKobo).toBe(11500); // 5% of 230,000
  });

  it("applies zero discount if the promo's seller has nothing in the cart", () => {
    const result = calculateOrderTotals({
      lines,
      commissionRate: 0.05,
      promo: { sellerId: "seller-not-in-cart", discountPercent: 50 }
    });
    expect(result.discountKobo).toBe(0);
    expect(result.totalKobo).toBe(250000);
  });
});

describe("calculateSellerPayouts", () => {
  it("splits payout proportionally across multiple sellers, minus commission", () => {
    const payouts = calculateSellerPayouts(
      [
        { priceKobo: 100000, quantity: 2, sellerId: sellerA }, // 200,000
        { priceKobo: 50000, quantity: 1, sellerId: sellerB } // 50,000
      ],
      0.05
    );
    expect(payouts.get(sellerA)).toBe(190000); // 200,000 - 5%
    expect(payouts.get(sellerB)).toBe(47500); // 50,000 - 5%
  });

  it("combines multiple line items from the same seller before splitting", () => {
    const payouts = calculateSellerPayouts(
      [
        { priceKobo: 10000, quantity: 1, sellerId: sellerA },
        { priceKobo: 20000, quantity: 1, sellerId: sellerA }
      ],
      0.1
    );
    expect(payouts.get(sellerA)).toBe(27000); // (10,000 + 20,000) - 10%
    expect(payouts.size).toBe(1);
  });

  it("returns zero commission taken when the rate is zero", () => {
    const payouts = calculateSellerPayouts([{ priceKobo: 100000, quantity: 1, sellerId: sellerA }], 0);
    expect(payouts.get(sellerA)).toBe(100000);
  });

  it("deducts a seller's own promo discount from their payout, not from other sellers", () => {
    const payouts = calculateSellerPayouts(
      [
        { priceKobo: 100000, quantity: 2, sellerId: sellerA }, // 200,000 gross
        { priceKobo: 50000, quantity: 1, sellerId: sellerB } // 50,000 gross, no discount
      ],
      0.05,
      { sellerId: sellerA, discountKobo: 20000 }
    );
    // Seller A: (200,000 - 20,000) - 5% = 171,000. The discount is THEIRS to absorb.
    expect(payouts.get(sellerA)).toBe(171000);
    // Seller B is completely unaffected by seller A's promo code.
    expect(payouts.get(sellerB)).toBe(47500);
  });

  it("never lets a discount push a seller's payout base below zero", () => {
    const payouts = calculateSellerPayouts(
      [{ priceKobo: 10000, quantity: 1, sellerId: sellerA }],
      0.05,
      { sellerId: sellerA, discountKobo: 999999 }
    );
    expect(payouts.get(sellerA)).toBe(0);
  });

  it("ignores a discount for a seller who isn't actually in this order", () => {
    const payouts = calculateSellerPayouts(
      [{ priceKobo: 100000, quantity: 1, sellerId: sellerA }],
      0.05,
      { sellerId: "not-in-this-order", discountKobo: 50000 }
    );
    expect(payouts.get(sellerA)).toBe(95000); // unaffected
  });
});
