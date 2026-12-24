import { describe, it, expect } from "vitest";
import { storeUrl } from "./store-url";

describe("storeUrl", () => {
  it("uses the custom handle when the seller has one", () => {
    expect(storeUrl({ id: "abc123", customHandle: "amaka-fashion" })).toBe("/store/amaka-fashion");
  });

  it("falls back to the raw id when there's no custom handle", () => {
    expect(storeUrl({ id: "abc123", customHandle: null })).toBe("/store/abc123");
  });

  it("falls back to the raw id when customHandle is undefined", () => {
    expect(storeUrl({ id: "abc123" })).toBe("/store/abc123");
  });
});
