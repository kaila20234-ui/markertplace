"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useCurrency } from "@/lib/currency-context";

export default function MakeOfferButton({ listingId, priceKobo }: { listingId: string; priceKobo: number }) {
  const router = useRouter();
  const { currencyCode } = useCurrency();
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await fetch(`/api/listings/${listingId}/offers`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ offerAmountKobo: Math.round(Number(amount) * 100) })
    });
    setLoading(false);
    if (res.status === 401) {
      router.push("/sign-in");
      return;
    }
    if (!res.ok) {
      const data = await res.json();
      setError(data.error ?? "Couldn't send that offer.");
      return;
    }
    setSent(true);
  }

  if (sent) {
    return (
      <p className="text-xs text-ink-500 text-center">
        Offer sent. Track it on your <a href="/offers" className="underline text-ink-700">offers page</a>.
      </p>
    );
  }

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="btn-ghost w-full">
        Make an offer
      </button>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="card p-3.5 bg-ink-50">
      <label className="label">Your offer ({currencyCode})</label>
      <input
        type="number"
        className="input mb-2"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        max={priceKobo / 100 - 1}
        required
      />
      {error && <p className="text-xs text-red-600 mb-2">{error}</p>}
      <div className="flex gap-2">
        <button type="button" onClick={() => setOpen(false)} className="btn-ghost btn-sm flex-1">
          Cancel
        </button>
        <button type="submit" disabled={loading} className="btn-primary btn-sm flex-1">
          {loading ? "Sending…" : "Send offer"}
        </button>
      </div>
    </form>
  );
}
