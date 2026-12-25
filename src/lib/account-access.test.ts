import { describe, expect, it } from "vitest";
import { hasAccountRole } from "./account-access";

describe("hasAccountRole", () => {
  it("allows only the account's assigned buyer or seller role", () => {
    expect(hasAccountRole({ role: "BUYER", isAdmin: false, isSuspended: false }, "BUYER")).toBe(true);
    expect(hasAccountRole({ role: "BUYER", isAdmin: false, isSuspended: false }, "SELLER")).toBe(false);
    expect(hasAccountRole({ role: "SELLER", isAdmin: false, isSuspended: false }, "SELLER")).toBe(true);
    expect(hasAccountRole({ role: "SELLER", isAdmin: false, isSuspended: false }, "BUYER")).toBe(false);
  });

  it("does not grant buyer or seller access to admins or missing accounts", () => {
    expect(hasAccountRole({ role: "ADMIN", isAdmin: true, isSuspended: false }, "SELLER")).toBe(false);
    expect(hasAccountRole(null, "BUYER")).toBe(false);
  });

  it("does not grant role access to suspended accounts", () => {
    expect(hasAccountRole({ role: "BUYER", isAdmin: false, isSuspended: true }, "BUYER")).toBe(false);
  });
});
