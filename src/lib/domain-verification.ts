import { promises as dns } from "dns";
import crypto from "crypto";

export function generateVerificationToken() {
  return `marketplace-verify-${crypto.randomBytes(12).toString("hex")}`;
}

// The seller adds a TXT record at _marketplace-verify.<their-domain> containing this
// token. If we can look it up and it matches, they've proven control of the domain's
// DNS — the same technique Google Search Console, Vercel, and most platforms use.
export async function verifyDomainOwnership(domain: string, expectedToken: string): Promise<boolean> {
  try {
    const records = await dns.resolveTxt(`_marketplace-verify.${domain}`);
    const flat = records.map((chunks) => chunks.join(""));
    return flat.includes(expectedToken);
  } catch {
    // NXDOMAIN, no TXT record yet, or a DNS resolution failure — all mean "not verified yet".
    return false;
  }
}
