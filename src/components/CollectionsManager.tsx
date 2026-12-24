"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Collection = { id: string; name: string };
type ListingRow = { id: string; title: string; collectionId: string | null; isPinned: boolean };

export default function CollectionsManager({
  initialCollections,
  initialListings,
  collectionsEnabled,
  pinningEnabled
}: {
  initialCollections: Collection[];
  initialListings: ListingRow[];
  collectionsEnabled: boolean;
  pinningEnabled: boolean;
}) {
  const router = useRouter();
  const [collections, setCollections] = useState(initialCollections);
  const [listings, setListings] = useState(initialListings);
  const [newName, setNewName] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function createCollection(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/seller/collections", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newName })
    });
    if (!res.ok) {
      const data = await res.json();
      setError(data.error ?? "Couldn't create collection.");
      return;
    }
    const created = await res.json();
    setCollections((prev) => [...prev, created]);
    setNewName("");
  }

  async function deleteCollection(id: string) {
    if (!confirm("Remove this collection?")) return;
    await fetch(`/api/seller/collections/${id}`, { method: "DELETE" });
    setCollections((prev) => prev.filter((c) => c.id !== id));
    setListings((prev) => prev.map((l) => (l.collectionId === id ? { ...l, collectionId: null } : l)));
  }

  async function assignCollection(listingId: string, collectionId: string | null) {
    await fetch(`/api/listings/${listingId}/collection`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ collectionId })
    });
    setListings((prev) => prev.map((l) => (l.id === listingId ? { ...l, collectionId } : l)));
  }

  async function togglePin(listingId: string, pin: boolean) {
    const res = await fetch(`/api/listings/${listingId}/pin`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin })
    });
    if (!res.ok) {
      const data = await res.json();
      alert(data.error ?? "Couldn't update pin.");
      return;
    }
    setListings((prev) => prev.map((l) => (l.id === listingId ? { ...l, isPinned: pin } : l)));
    router.refresh();
  }

  return (
    <div className="space-y-8 max-w-2xl">
      <div className={`card p-5 relative ${!collectionsEnabled ? "opacity-60" : ""}`}>
        {!collectionsEnabled && (
          <div className="absolute inset-0 bg-surface/70 rounded-xl flex items-center justify-center">
            <span className="badge-brass">Requires Pro plan</span>
          </div>
        )}
        <h2 className="font-display text-base text-ink-900 mb-3">Your collections</h2>
        <form onSubmit={createCollection} className="flex gap-2 mb-4">
          <input
            className="input"
            placeholder="e.g. New Arrivals"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            disabled={!collectionsEnabled}
            required
          />
          <button type="submit" disabled={!collectionsEnabled} className="btn-primary btn-sm shrink-0">
            Add
          </button>
        </form>
        {error && <p className="text-xs text-red-600 mb-2">{error}</p>}
        <div className="flex flex-wrap gap-2">
          {collections.map((c) => (
            <span key={c.id} className="badge-verified">
              {c.name}
              <button onClick={() => deleteCollection(c.id)} className="ml-1 text-ink-400 hover:text-red-600">
                ×
              </button>
            </span>
          ))}
          {collections.length === 0 && <p className="text-xs text-ink-400">No collections yet.</p>}
        </div>
      </div>

      <div className="card p-5">
        <h2 className="font-display text-base text-ink-900 mb-3">Assign your listings</h2>
        <div className="space-y-2">
          {listings.map((listing) => (
            <div key={listing.id} className="flex items-center gap-3 py-2 border-b border-ink-50 last:border-0">
              <p className="text-sm text-ink-800 flex-1 truncate">{listing.title}</p>
              <select
                className="input w-40 text-xs"
                value={listing.collectionId ?? ""}
                onChange={(e) => assignCollection(listing.id, e.target.value || null)}
                disabled={!collectionsEnabled}
              >
                <option value="">No collection</option>
                {collections.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <label className="flex items-center gap-1 text-xs text-ink-500">
                <input
                  type="checkbox"
                  checked={listing.isPinned}
                  disabled={!pinningEnabled}
                  onChange={(e) => togglePin(listing.id, e.target.checked)}
                />
                Pin
              </label>
            </div>
          ))}
          {listings.length === 0 && <p className="text-xs text-ink-400">No active listings yet.</p>}
        </div>
      </div>
    </div>
  );
}
