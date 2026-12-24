import { describe, it, expect } from "vitest";
import { authenticator } from "otplib";
import { generateTwoFactorSecret, verifyTwoFactorToken } from "./two-factor";

describe("two-factor auth", () => {
  it("generates a usable base32 secret", () => {
    const secret = generateTwoFactorSecret();
    expect(secret).toBeTruthy();
    expect(secret.length).toBeGreaterThan(10);
  });

  it("accepts a correctly generated current code", () => {
    const secret = generateTwoFactorSecret();
    const validToken = authenticator.generate(secret);
    expect(verifyTwoFactorToken(secret, validToken)).toBe(true);
  });

  it("rejects an incorrect code", () => {
    const secret = generateTwoFactorSecret();
    expect(verifyTwoFactorToken(secret, "000000")).toBe(false);
  });

  it("rejects a code generated against a different secret", () => {
    const secretA = generateTwoFactorSecret();
    const secretB = generateTwoFactorSecret();
    const tokenForB = authenticator.generate(secretB);
    expect(verifyTwoFactorToken(secretA, tokenForB)).toBe(false);
  });

  it("does not throw on garbage input", () => {
    expect(() => verifyTwoFactorToken("not-a-real-secret", "abc")).not.toThrow();
  });
});
