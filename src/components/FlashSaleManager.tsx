"use client";

import { useState } from "react";

type Sale = { id: string; title: string; startsAt: string; endsAt: string; isActive: boolean; listingCount: number };
type Listing = { id: string; title: string };

export default function FlashSaleManager({ initialSales, listings }: { initialSales: Sale[]; listings: Listing[] }) {
  const [sales, setSales] = useState(initialSales);
  const [title, setTitle] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [discountPercent, setDiscountPercent] = useState("20");
  const [selectedListings, setSelectedListings] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function toggleListing(id: string) {
    setSelectedListings((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (selectedListings.size === 0) {
      setError("Select at least one listing.");
      return;
    }
    setLoading(true);
    const res = await fetch("/api/admin/flash-sales", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        startsAt: new Date(startsAt).toISOString(),
        endsAt: new Date(endsAt).toISOString(),
        listings: Array.from(selectedListings).map((listingId) => ({
          listingId,
          discountPercent: Number(discountPercent)
        }))
      })
    });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json();
      setError(data.error?.formErrors?.[0] ?? data.error ?? "Couldn't create the flash sale.");
      return;
    }
    const created = await res.json();
    setSales((prev) => [{ id: created.id, title, startsAt, endsAt, isActive: true, listingCount: selectedListings.size }, ...prev]);
    setTitle("");
    setSelectedListings(new Set());
  }

  async function toggleActive(id: string, isActive: boolean) {
    await fetch(`/api/admin/flash-sales/${id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive })
    });
    setSales((prev) => prev.map((s) => (s.id === id ? { ...s, isActive } : s)));
  }

  return (
    <div className="space-y-8 max-w-2xl">
      <div className="card p-5">
        <h2 className="font-display text-base text-ink-900 mb-3">Create a flash sale</h2>
        <form onSubmit={handleCreate} className="space-y-3">
          <input className="input" placeholder="Title (e.g. Weekend Flash Sale)" value={title} onChange={(e) => setTitle(e.target.value)} required />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Starts</label>
              <input type="datetime-local" className="input" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} required />
            </div>
            <div>
              <label className="label">Ends</label>
              <input type="datetime-local" className="input" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} required />
            </div>
          </div>
          <div>
            <label className="label">Discount percentage</label>
            <input type="number" min={5} max={80} className="input" value={discountPercent} onChange={(e) => setDiscountPercent(e.target.value)} />
          </div>
          <div>
            <label className="label">Select listings ({selectedListings.size} chosen)</label>
            <div className="max-h-48 overflow-y-auto border border-ink-100 rounded-lg p-2 space-y-1">
              {listings.map((l) => (
                <label key={l.id} className="flex items-center gap-2 text-sm py-1">
                  <input type="checkbox" checked={selectedListings.has(l.id)} onChange={() => toggleListing(l.id)} />
                  {l.title}
                </label>
              ))}
            </div>
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button type="submit" disabled={loading} className="btn-accent w-full">
            {loading ? "Creating…" : "Create flash sale"}
          </button>
        </form>
      </div>

      <div className="space-y-2">
        {sales.map((sale) => (
          <div key={sale.id} className="card p-3.5 flex items-center justify-between">
            <div>
              <p className="text-sm text-ink-800">{sale.title}</p>
              <p className="text-xs text-ink-400">
                {new Date(sale.startsAt).toLocaleString()} → {new Date(sale.endsAt).toLocaleString()} ·{" "}
                {sale.listingCount} listing(s)
              </p>
            </div>
            <button onClick={() => toggleActive(sale.id, !sale.isActive)} className="btn-ghost btn-sm">
              {sale.isActive ? "Deactivate" : "Activate"}
            </button>
          </div>
        ))}
        {sales.length === 0 && <p className="text-sm text-ink-400 py-6 text-center">No flash sales yet.</p>}
      </div>
    </div>
  );
}
