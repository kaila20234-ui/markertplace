"use client";

import { useState } from "react";

export default function DomainVerificationPanel({
  domain,
  verified,
  token,
  onVerified
}: {
  domain: string | null;
  verified: boolean;
  token: string | null;
  onVerified: () => void;
}) {
  const [checking, setChecking] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  if (!domain) return null;

  if (verified) {
    return (
      <p className="text-xs text-ink-600 bg-ink-50 rounded-lg px-3 py-2">
        ✓ Verified — your storefront is live at <span className="font-medium">{domain}</span>
      </p>
    );
  }

  if (!token) {
    return (
      <p className="text-xs text-ink-400">
        Save your changes first — we'll generate a verification code for this domain.
      </p>
    );
  }

  async function handleVerify() {
    setChecking(true);
    setMessage(null);
    const res = await fetch("/api/seller/storefront/verify-domain", { method: "POST" });
    const data = await res.json();
    setChecking(false);
    setMessage(data.message);
    if (data.verified) onVerified();
  }

  return (
    <div className="bg-ink-50 rounded-lg p-3.5">
      <p className="text-xs text-ink-600 mb-2">
        To prove you own <span className="font-medium">{domain}</span>, add this DNS TXT record:
      </p>
      <div className="bg-surface rounded-md p-2.5 mb-2 font-mono text-[11px] text-ink-700 overflow-x-auto">
        <div>Host: _marketplace-verify.{domain.replace(/^www\./, "")}</div>
        <div>Type: TXT</div>
        <div>Value: {token}</div>
      </div>
      <p className="text-xs text-ink-400 mb-3">
        Also point your domain's main record (A or CNAME) to this platform so visitor
        traffic actually reaches your storefront — your DNS provider's support docs will
        show you how.
      </p>
      <button onClick={handleVerify} disabled={checking} className="btn-primary btn-sm">
        {checking ? "Checking…" : "Verify domain"}
      </button>
      {message && <p className="text-xs text-ink-500 mt-2">{message}</p>}
    </div>
  );
}
