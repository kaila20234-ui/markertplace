"use client";

import { useState } from "react";

type Bundle = { id: string; name: string; discountPercent: number; isActive: boolean; items: string[] };
type Listing = { id: string; title: string };

export default function BundleManager({ initialBundles, listings }: { initialBundles: Bundle[]; listings: Listing[] }) {
  const [bundles, setBundles] = useState(initialBundles);
  const [name, setName] = useState("");
  const [discountPercent, setDiscountPercent] = useState("10");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (selected.size < 2) {
      setError("Select at least 2 listings.");
      return;
    }
    setLoading(true);
    const res = await fetch("/api/seller/bundles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, discountPercent: Number(discountPercent), listingIds: Array.from(selected) })
    });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json();
      setError(data.error?.formErrors?.[0] ?? data.error ?? "Couldn't create the bundle.");
      return;
    }
    const items = listings.filter((l) => selected.has(l.id)).map((l) => l.title);
    setBundles((prev) => [
      { id: crypto.randomUUID(), name, discountPercent: Number(discountPercent), isActive: true, items },
      ...prev
    ]);
    setName("");
    setSelected(new Set());
  }

  async function deactivate(id: string) {
    await fetch(`/api/seller/bundles/${id}`, { method: "DELETE" });
    setBundles((prev) => prev.map((b) => (b.id === id ? { ...b, isActive: false } : b)));
  }

  return (
    <div className="max-w-lg space-y-6">
      <div className="card p-5">
        <h2 className="font-display text-base text-ink-900 mb-3">Create a bundle</h2>
        <form onSubmit={handleCreate} className="space-y-3">
          <input
            className="input"
            placeholder="Bundle name (e.g. Starter Skincare Set)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <div>
            <label className="label">Discount %</label>
            <input
              type="number"
              min={5}
              max={50}
              className="input"
              value={discountPercent}
              onChange={(e) => setDiscountPercent(e.target.value)}
            />
          </div>
          <div>
            <label className="label">Select listings ({selected.size} chosen)</label>
            <div className="max-h-48 overflow-y-auto border border-ink-100 rounded-lg p-2 space-y-1">
              {listings.map((l) => (
                <label key={l.id} className="flex items-center gap-2 text-sm py-1">
                  <input type="checkbox" checked={selected.has(l.id)} onChange={() => toggle(l.id)} />
                  {l.title}
                </label>
              ))}
            </div>
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? "Creating…" : "Create bundle"}
          </button>
        </form>
      </div>

      <div className="space-y-2">
        {bundles.map((b) => (
          <div key={b.id} className="card p-3.5 flex items-center justify-between">
            <div>
              <p className="text-sm text-ink-800">
                {b.name} · {b.discountPercent}% off
              </p>
              <p className="text-xs text-ink-400">{b.items.join(", ")}</p>
            </div>
            {b.isActive ? (
              <button onClick={() => deactivate(b.id)} className="text-xs text-ink-400 hover:text-red-600">
                Deactivate
              </button>
            ) : (
              <span className="text-xs text-ink-300">Inactive</span>
            )}
          </div>
        ))}
        {bundles.length === 0 && <p className="text-sm text-ink-400 py-6 text-center">No bundles yet.</p>}
      </div>
    </div>
  );
}
