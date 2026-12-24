import { describe, it, expect } from "vitest";
import { getStorefrontFeatures } from "./storefront-tier";

describe("getStorefrontFeatures", () => {
  it("gives Free tier no customization features", () => {
    const features = getStorefrontFeatures("Free");
    expect(Object.values(features).every((v) => v === false)).toBe(true);
  });

  it("falls back to Free-tier restrictions for an unknown or missing plan name", () => {
    expect(getStorefrontFeatures(undefined)).toEqual(getStorefrontFeatures("Free"));
    expect(getStorefrontFeatures("NotARealPlan")).toEqual(getStorefrontFeatures("Free"));
  });

  it("unlocks basic branding on Basic but not custom handle or video", () => {
    const features = getStorefrontFeatures("Basic");
    expect(features.customBanner).toBe(true);
    expect(features.accentColor).toBe(true);
    expect(features.customHandle).toBe(false);
    expect(features.videoBanner).toBe(false);
  });

  it("unlocks handle, video, pinning, and collections on Pro but not analytics or promo codes", () => {
    const features = getStorefrontFeatures("Pro");
    expect(features.customHandle).toBe(true);
    expect(features.pinnedProducts).toBe(true);
    expect(features.collections).toBe(true);
    expect(features.analytics).toBe(false);
    expect(features.promoCodes).toBe(false);
    expect(features.customDomain).toBe(false);
  });

  it("unlocks everything on Premium", () => {
    const features = getStorefrontFeatures("Premium");
    expect(Object.values(features).every((v) => v === true)).toBe(true);
  });

  it("plans are strictly additive — every feature on Basic is also on Pro and Premium", () => {
    const basic = getStorefrontFeatures("Basic");
    const pro = getStorefrontFeatures("Pro");
    const premium = getStorefrontFeatures("Premium");

    for (const key of Object.keys(basic) as (keyof typeof basic)[]) {
      if (basic[key]) {
        expect(pro[key]).toBe(true);
        expect(premium[key]).toBe(true);
      }
    }
    for (const key of Object.keys(pro) as (keyof typeof pro)[]) {
      if (pro[key]) {
        expect(premium[key]).toBe(true);
      }
    }
  });
});
