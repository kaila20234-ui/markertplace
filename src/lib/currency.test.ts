import { describe, it, expect } from "vitest";
import { formatMoney } from "./currency";

describe("formatMoney", () => {
  it("formats kobo as naira with the ₦ symbol by default", () => {
    expect(formatMoney(150000)).toBe("₦1,500");
  });

  it("rounds to whole currency units (no kobo shown)", () => {
    expect(formatMoney(150050)).toBe("₦1,501"); // 1500.50 rounds up
  });

  it("formats zero correctly", () => {
    expect(formatMoney(0)).toBe("₦0");
  });

  it("respects an explicit currency code", () => {
    expect(formatMoney(150000, "USD")).toBe("$1,500");
  });

  it("handles large amounts with thousands separators", () => {
    expect(formatMoney(123456789)).toBe("₦1,234,568");
  });
});
