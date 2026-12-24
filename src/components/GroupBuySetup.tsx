"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Existing = { targetQuantity: number; discountPercent: number; currentQuantity: number; expiresAt: string } | null;

export default function GroupBuySetup({ listingId, existing }: { listingId: string; existing: Existing }) {
  const router = useRouter();
  const [targetQuantity, setTargetQuantity] = useState("10");
  const [discountPercent, setDiscountPercent] = useState("15");
  const [expiresAt, setExpiresAt] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await fetch(`/api/listings/${listingId}/group-buy`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        targetQuantity: Number(targetQuantity),
        discountPercent: Number(discountPercent),
        expiresAt: new Date(expiresAt).toISOString()
      })
    });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json();
      setError(data.error?.formErrors?.[0] ?? data.error ?? "Couldn't start the group buy.");
      return;
    }
    router.refresh();
  }

  if (existing) {
    return (
      <div className="card p-4 bg-brass-50 border-brass-200">
        <p className="text-sm text-brass-700">
          {existing.currentQuantity} of {existing.targetQuantity} joined · {existing.discountPercent}% off once
          unlocked · ends {new Date(existing.expiresAt).toLocaleDateString()}
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleCreate} className="card p-4 space-y-3">
      <p className="text-xs text-ink-500">
        Buyers commit now; nobody's charged until enough people join to unlock the discount.
      </p>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">Buyers needed</label>
          <input type="number" min={2} className="input" value={targetQuantity} onChange={(e) => setTargetQuantity(e.target.value)} />
        </div>
        <div>
          <label className="label">Discount %</label>
          <input type="number" min={5} max={70} className="input" value={discountPercent} onChange={(e) => setDiscountPercent(e.target.value)} />
        </div>
      </div>
      <div>
        <label className="label">Expires</label>
        <input type="datetime-local" className="input" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} required />
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button type="submit" disabled={loading} className="btn-primary w-full">
        {loading ? "Starting…" : "Start group buy"}
      </button>
    </form>
  );
}
