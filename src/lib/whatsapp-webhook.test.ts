import { createHmac } from "crypto";
import { describe, expect, it } from "vitest";
import { isValidWhatsAppSignature } from "./whatsapp-webhook";

describe("isValidWhatsAppSignature", () => {
  const body = "{\"entry\":[]}";
  const secret = "test-app-secret";
  const signature = `sha256=${createHmac("sha256", secret).update(body).digest("hex")}`;

  it("accepts a valid signature for the exact raw body", () => {
    expect(isValidWhatsAppSignature(body, signature, secret)).toBe(true);
    expect(isValidWhatsAppSignature(`${body} `, signature, secret)).toBe(false);
  });

  it("rejects missing and malformed signatures", () => {
    expect(isValidWhatsAppSignature(body, null, secret)).toBe(false);
    expect(isValidWhatsAppSignature(body, "invalid", secret)).toBe(false);
  });
});
