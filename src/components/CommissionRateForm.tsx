"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function CommissionRateForm({ currentRate }: { currentRate: number }) {
  const router = useRouter();
  const [rate, setRate] = useState(String(currentRate * 100));
  const [status, setStatus] = useState<"idle" | "saving" | "saved">("idle");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("saving");
    await fetch("/api/admin/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ commissionRate: Number(rate) / 100 })
    });
    setStatus("saved");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="flex items-end gap-2">
      <div className="flex-1">
        <label className="label">Percentage per sale</label>
        <input
          type="number"
          step="0.1"
          min="0"
          max="100"
          className="input"
          value={rate}
          onChange={(e) => setRate(e.target.value)}
        />
      </div>
      <button type="submit" className="btn-primary btn-sm">
        {status === "saving" ? "Saving…" : status === "saved" ? "Saved" : "Save"}
      </button>
    </form>
  );
}
