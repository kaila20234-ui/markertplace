"use client";

import { useState } from "react";

export default function ReferralLinkCard({
  referralCode,
  referralCount,
  bonusListingSlots
}: {
  referralCode: string;
  referralCount: number;
  bonusListingSlots: number;
}) {
  const [copied, setCopied] = useState(false);
  const link = typeof window !== "undefined" ? `${window.location.origin}/seller-sign-up?ref=${referralCode}` : "";

  function handleCopy() {
    navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="card p-5">
      <h2 className="font-display text-base text-ink-900 mb-1">Refer other sellers</h2>
      <p className="text-sm text-ink-500 mb-4">
        Share your link — you both get 2 bonus listing slots when they sign up.{" "}
        {referralCount > 0 && `${referralCount} people have joined through your link so far.`}
        {bonusListingSlots > 0 && ` You have ${bonusListingSlots} bonus slots active.`}
      </p>
      <div className="flex gap-2">
        <input readOnly value={link} className="input text-xs" />
        <button onClick={handleCopy} className="btn-ghost btn-sm shrink-0">
          {copied ? "Copied" : "Copy link"}
        </button>
      </div>
    </div>
  );
}
