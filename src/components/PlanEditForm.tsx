"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Plan = { id: string; name: string; priceMonthly: number; maxListings: number };

export default function PlanEditForm({ plan, currencyCode }: { plan: Plan; currencyCode: string }) {
  const router = useRouter();
  const [priceAmount, setPriceAmount] = useState(String(plan.priceMonthly / 100));
  const [maxListings, setMaxListings] = useState(String(plan.maxListings));
  const [status, setStatus] = useState<"idle" | "saving" | "saved">("idle");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("saving");
    await fetch(`/api/admin/plans/${plan.id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        priceMonthly: Math.round(Number(priceAmount) * 100),
        maxListings: Number(maxListings)
      })
    });
    setStatus("saved");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit}>
      <h3 className="font-display text-sm text-ink-900 mb-3">{plan.name}</h3>
      <div className="grid grid-cols-2 gap-2 mb-3">
        <div>
          <label className="label">Price ({currencyCode}/mo)</label>
          <input type="number" className="input" value={priceAmount} onChange={(e) => setPriceAmount(e.target.value)} />
        </div>
        <div>
          <label className="label">Max listings</label>
          <input type="number" className="input" value={maxListings} onChange={(e) => setMaxListings(e.target.value)} />
        </div>
      </div>
      <button type="submit" className="btn-ghost btn-sm w-full">
        {status === "saving" ? "Saving…" : status === "saved" ? "Saved" : "Save changes"}
      </button>
    </form>
  );
}
