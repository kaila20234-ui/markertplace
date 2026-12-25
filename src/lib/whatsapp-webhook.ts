import { createHmac, timingSafeEqual } from "crypto";

export function isValidWhatsAppSignature(rawBody: string, signature: string | null, appSecret: string) {
  const match = signature?.match(/^sha256=([a-f0-9]{64})$/i);
  if (!match) return false;

  const expected = createHmac("sha256", appSecret).update(rawBody).digest();
  const received = Buffer.from(match[1], "hex");
  return timingSafeEqual(expected, received);
}
