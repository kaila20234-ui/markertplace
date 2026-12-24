"use client";

import { useState } from "react";
import { NIGERIAN_STATES } from "@/lib/nigerian-states";

type PickupPoint = { id: string; name: string; address: string; state: string; contactPhone: string | null; isActive: boolean };

export default function PickupPointManager({ initialPoints }: { initialPoints: PickupPoint[] }) {
  const [points, setPoints] = useState(initialPoints);
  const [form, setForm] = useState({ name: "", address: "", state: "", contactPhone: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await fetch("/api/admin/pickup-points", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form)
    });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json();
      setError(data.error ?? "Couldn't add that pickup point.");
      return;
    }
    const created = await res.json();
    setPoints((prev) => [...prev, created]);
    setForm({ name: "", address: "", state: "", contactPhone: "" });
  }

  async function toggleActive(id: string, isActive: boolean) {
    await fetch(`/api/admin/pickup-points/${id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive })
    });
    setPoints((prev) => prev.map((p) => (p.id === id ? { ...p, isActive } : p)));
  }

  return (
    <div className="max-w-lg space-y-6">
      <div className="card p-5">
        <h2 className="font-display text-base text-ink-900 mb-3">Add a pickup point</h2>
        <form onSubmit={handleCreate} className="space-y-3">
          <input
            className="input"
            placeholder="Name (e.g. Ikeja Hub)"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
          <input
            className="input"
            placeholder="Address"
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            required
          />
          <select className="input" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} required>
            <option value="">Select a state</option>
            {NIGERIAN_STATES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <input
            className="input"
            placeholder="Contact phone (optional)"
            value={form.contactPhone}
            onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
          />
          {error && <p className="text-xs text-red-600">{error}</p>}
          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? "Adding…" : "Add pickup point"}
          </button>
        </form>
      </div>

      <div className="space-y-2">
        {points.map((p) => (
          <div key={p.id} className="card p-3.5 flex items-center justify-between">
            <div>
              <p className="text-sm text-ink-800">{p.name}</p>
              <p className="text-xs text-ink-400">{p.address} · {p.state}</p>
            </div>
            <button onClick={() => toggleActive(p.id, !p.isActive)} className="btn-ghost btn-sm">
              {p.isActive ? "Deactivate" : "Activate"}
            </button>
          </div>
        ))}
        {points.length === 0 && <p className="text-sm text-ink-400 py-6 text-center">No pickup points yet.</p>}
      </div>
    </div>
  );
}
