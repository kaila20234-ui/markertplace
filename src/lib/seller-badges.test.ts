import { describe, it, expect } from "vitest";
import { computeTier } from "./seller-badges";

describe("computeTier", () => {
  it("returns null for a seller below every threshold", () => {
    expect(computeTier(2, 5, 2)).toBeNull();
  });

  it("requires at least 5 completed orders for Bronze, regardless of rating", () => {
    expect(computeTier(4, 5, 4)).toBeNull();
    expect(computeTier(5, null, 0)).toBe("Bronze");
  });

  it("does not grant Silver on order count alone without enough qualifying reviews", () => {
    expect(computeTier(25, 4.2, 2)).toBe("Bronze"); // only 2 reviews, needs 5
    expect(computeTier(25, 3.5, 10)).toBe("Bronze"); // rating too low
    expect(computeTier(25, 4.2, 5)).toBe("Silver");
  });

  it("does not grant Gold without both high volume and a strong, well-reviewed rating", () => {
    expect(computeTier(150, 4.5, 9)).toBe("Silver"); // one review short of Gold's minimum
    expect(computeTier(50, 4.9, 20)).toBe("Silver"); // not enough completed orders
    expect(computeTier(150, 4.5, 10)).toBe("Gold");
  });

  it("a seller with two 5-star reviews doesn't outrank one with fifty solid reviews", () => {
    const fewButPerfect = computeTier(6, 5.0, 2);
    const manyAndSolid = computeTier(150, 4.6, 50);
    expect(fewButPerfect).toBe("Bronze");
    expect(manyAndSolid).toBe("Gold");
  });
});
