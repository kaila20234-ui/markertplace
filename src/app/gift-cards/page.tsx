"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useCurrency } from "@/lib/currency-context";

const PRESET_AMOUNTS = [5000, 10000, 25000, 50000];

export default function GiftCardsPage() {
  const router = useRouter();
  const { format } = useCurrency();
  const [amount, setAmount] = useState("10000");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handlePurchase(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await fetch("/api/gift-cards/purchase", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        amountKobo: Math.round(Number(amount) * 100),
        ...(recipientEmail.trim() && { recipientEmail: recipientEmail.trim() })
      })
    });
    setLoading(false);
    if (res.status === 401) {
      router.push("/sign-in");
      return;
    }
    if (!res.ok) {
      const data = await res.json();
      setError(data.error?.formErrors?.[0] ?? "Couldn't start the purchase.");
      return;
    }
    const data = await res.json();
    window.location.href = data.authorizationUrl;
  }

  return (
    <div className="max-w-md mx-auto">
      <p className="text-brass-600 text-xs tracking-[0.2em] uppercase mb-2">Gift cards</p>
      <h1 className="font-display text-2xl text-ink-900 mb-1">Give a Marketplace gift card</h1>
      <p className="text-sm text-ink-500 mb-6">Redeemable on any purchase, platform-wide.</p>

      <form onSubmit={handlePurchase} className="space-y-4">
        <div>
          <label className="label">Amount</label>
          <div className="grid grid-cols-4 gap-2 mb-2">
            {PRESET_AMOUNTS.map((a) => (
              <button
                key={a}
                type="button"
                onClick={() => setAmount(String(a))}
                className={Number(amount) === a ? "btn-primary btn-sm" : "btn-ghost btn-sm"}
              >
                {format(a * 100)}
              </button>
            ))}
          </div>
          <input type="number" className="input" value={amount} onChange={(e) => setAmount(e.target.value)} min={1000} />
        </div>

        <div>
          <label className="label">Recipient email (optional — leave blank to buy for yourself)</label>
          <input
            type="email"
            className="input"
            value={recipientEmail}
            onChange={(e) => setRecipientEmail(e.target.value)}
            placeholder="friend@example.com"
          />
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <button type="submit" disabled={loading} className="btn-accent w-full">
          {loading ? "Redirecting to payment…" : `Buy gift card — ${format(Number(amount) * 100)}`}
        </button>
      </form>
    </div>
  );
}
