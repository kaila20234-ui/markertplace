"use client";

import { useState } from "react";

type PromoCode = {
  id: string;
  code: string;
  discountPercent: number;
  maxUses: number | null;
  usedCount: number;
  isActive: boolean;
  expiresAt: string | null;
};

export default function PromoCodeManager({ initialCodes, enabled }: { initialCodes: PromoCode[]; enabled: boolean }) {
  const [codes, setCodes] = useState(initialCodes);
  const [form, setForm] = useState({ code: "", discountPercent: "10", maxUses: "" });
  const [error, setError] = useState<string | null>(null);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/seller/promo-codes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: form.code,
        discountPercent: Number(form.discountPercent),
        maxUses: form.maxUses ? Number(form.maxUses) : null
      })
    });
    if (!res.ok) {
      const data = await res.json();
      setError(data.error ?? "Couldn't create that code.");
      return;
    }
    const created = await res.json();
    setCodes((prev) => [created, ...prev]);
    setForm({ code: "", discountPercent: "10", maxUses: "" });
  }

  async function deactivate(id: string) {
    await fetch(`/api/seller/promo-codes/${id}`, { method: "DELETE" });
    setCodes((prev) => prev.map((c) => (c.id === id ? { ...c, isActive: false } : c)));
  }

  return (
    <div className="max-w-md space-y-6">
      <div className={`card p-5 relative ${!enabled ? "opacity-60" : ""}`}>
        {!enabled && (
          <div className="absolute inset-0 bg-surface/70 rounded-xl flex items-center justify-center">
            <span className="badge-brass">Requires Premium plan</span>
          </div>
        )}
        <h2 className="font-display text-base text-ink-900 mb-3">Create a code</h2>
        <form onSubmit={handleCreate} className="space-y-3">
          <input
            className="input"
            placeholder="e.g. WELCOME10"
            value={form.code}
            onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
            disabled={!enabled}
            required
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              className="input"
              placeholder="Discount %"
              value={form.discountPercent}
              onChange={(e) => setForm({ ...form, discountPercent: e.target.value })}
              disabled={!enabled}
              required
            />
            <input
              type="number"
              className="input"
              placeholder="Max uses (optional)"
              value={form.maxUses}
              onChange={(e) => setForm({ ...form, maxUses: e.target.value })}
              disabled={!enabled}
            />
          </div>
          {error && <p className="text-xs text-red-600">{error}</p>}
          <button type="submit" disabled={!enabled} className="btn-primary w-full">
            Create code
          </button>
        </form>
      </div>

      <div className="space-y-2">
        {codes.map((c) => (
          <div key={c.id} className="card p-3.5 flex items-center justify-between">
            <div>
              <p className="text-sm text-ink-800 font-mono">{c.code}</p>
              <p className="text-xs text-ink-400">
                {c.discountPercent}% off · used {c.usedCount}
                {c.maxUses ? `/${c.maxUses}` : ""}
              </p>
            </div>
            {c.isActive ? (
              <button onClick={() => deactivate(c.id)} className="text-xs text-ink-400 hover:text-red-600">
                Deactivate
              </button>
            ) : (
              <span className="text-xs text-ink-300">Inactive</span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
