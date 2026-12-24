import { describe, it, expect } from "vitest";
import { buildTrackingUrl, KNOWN_COURIERS } from "./courier";

describe("buildTrackingUrl", () => {
  it("generates a valid tracking URL for a known courier", () => {
    const url = buildTrackingUrl("GIG Logistics", "GIG123456");
    expect(url).toContain("giglogistics.com");
    expect(url).toContain("GIG123456");
  });

  it("URL-encodes the tracking number", () => {
    const url = buildTrackingUrl("DHL", "ABC 123/456");
    expect(url).not.toContain(" ");
    expect(url).toContain(encodeURIComponent("ABC 123/456"));
  });

  it("returns null for an unrecognized courier rather than guessing a URL", () => {
    expect(buildTrackingUrl("Some Random Courier", "XYZ")).toBeNull();
  });

  it("KNOWN_COURIERS lists every courier that has a working pattern", () => {
    for (const courier of KNOWN_COURIERS) {
      expect(buildTrackingUrl(courier, "TEST123")).not.toBeNull();
    }
  });
});
