import { describe, expect, it } from "vitest";
import { hasAccountRole } from "./account-access";

describe("hasAccountRole", () => {
  it("allows only the account's assigned buyer or seller role", () => {
    expect(hasAccountRole({ role: "BUYER", isAdmin: false }, "BUYER")).toBe(true);
    expect(hasAccountRole({ role: "BUYER", isAdmin: false }, "SELLER")).toBe(false);
    expect(hasAccountRole({ role: "SELLER", isAdmin: false }, "SELLER")).toBe(true);
    expect(hasAccountRole({ role: "SELLER", isAdmin: false }, "BUYER")).toBe(false);
  });

  it("does not grant buyer or seller access to admins or missing accounts", () => {
    expect(hasAccountRole({ role: "ADMIN", isAdmin: true }, "SELLER")).toBe(false);
    expect(hasAccountRole(null, "BUYER")).toBe(false);
  });
});
