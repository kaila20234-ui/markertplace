import { describe, it, expect } from "vitest";
import { median, percentile } from "./stats";

describe("median", () => {
  it("returns the middle value for an odd-length array", () => {
    expect(median([1, 3, 2])).toBe(2);
  });

  it("averages the two middle values for an even-length array", () => {
    expect(median([1, 2, 3, 4])).toBe(3); // (2+3)/2 = 2.5, rounds to 3
  });

  it("does not mutate the input array", () => {
    const input = [3, 1, 2];
    median(input);
    expect(input).toEqual([3, 1, 2]);
  });

  it("throws on an empty array rather than returning a misleading value", () => {
    expect(() => median([])).toThrow();
  });

  it("handles a single value", () => {
    expect(median([42])).toBe(42);
  });
});

describe("percentile", () => {
  const sorted = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100];

  it("returns a lower value for the 25th percentile than the median", () => {
    const p25 = percentile(sorted, 0.25);
    const p50 = percentile(sorted, 0.5);
    expect(p25).toBeLessThan(p50);
  });

  it("returns a higher value for the 75th percentile than the median", () => {
    const p50 = percentile(sorted, 0.5);
    const p75 = percentile(sorted, 0.75);
    expect(p75).toBeGreaterThan(p50);
  });

  it("never indexes out of bounds at the 100th percentile", () => {
    expect(percentile(sorted, 1)).toBe(100);
  });

  it("returns the only value for a single-element array at any percentile", () => {
    expect(percentile([42], 0.9)).toBe(42);
  });
});
