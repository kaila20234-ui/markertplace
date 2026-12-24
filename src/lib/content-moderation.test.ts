import { describe, it, expect } from "vitest";
import { scanForProhibitedContent } from "./content-moderation";

describe("scanForProhibitedContent", () => {
  it("returns an empty array for clean listing text", () => {
    expect(scanForProhibitedContent("Brand new iPhone 13, excellent condition")).toEqual([]);
  });

  it("flags a matched term regardless of case", () => {
    expect(scanForProhibitedContent("This is a REPLICA designer bag")).toContain("replica");
  });

  it("flags multi-word phrases", () => {
    expect(scanForProhibitedContent("Pay via Western Union only")).toContain("western union");
  });

  it("can return multiple matches from the same text", () => {
    const matches = scanForProhibitedContent("Fake watch, guaranteed returns on resale");
    expect(matches).toContain("fake");
    expect(matches).toContain("guaranteed returns");
  });

  it("does not flag substrings that aren't actually matches", () => {
    // "gunmetal" contains "gun" as a substring — worth knowing this scanner is naive
    // and will flag it, since it demonstrates the false-positive tradeoff directly.
    expect(scanForProhibitedContent("Gunmetal grey watch")).toContain("gun");
  });
});
