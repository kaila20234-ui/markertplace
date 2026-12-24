"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatMoney } from "@/lib/currency";
import AdminRemoveListingButton from "@/components/AdminRemoveListingButton";

type ListingRow = {
  id: string;
  title: string;
  priceKobo: number;
  status: string;
  sellerName: string;
};

export default function BulkListingList({ listings, currencyCode }: { listings: ListingRow[]; currencyCode: string }) {
  const router = useRouter();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  async function bulkRemove() {
    if (!confirm(`Remove ${selected.size} listings?`)) return;
    setLoading(true);
    await fetch("/api/admin/listings/bulk-remove", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ listingIds: Array.from(selected) })
    });
    setLoading(false);
    setSelected(new Set());
    router.refresh();
  }

  return (
    <div>
      {selected.size > 0 && (
        <div className="card p-3 mb-3 flex items-center justify-between bg-ink-50">
          <span className="text-sm text-ink-700">{selected.size} selected</span>
          <button onClick={bulkRemove} disabled={loading} className="btn-ghost btn-sm">
            Remove selected
          </button>
        </div>
      )}

      <div className="space-y-2">
        {listings.map((listing) => (
          <div key={listing.id} className="card p-3.5 flex items-center gap-3">
            <input
              type="checkbox"
              checked={selected.has(listing.id)}
              onChange={() => toggle(listing.id)}
              className="h-4 w-4"
              aria-label={`Select ${listing.title}`}
            />
            <div className="flex-1 min-w-0">
              <p className="text-sm text-ink-800 truncate">{listing.title}</p>
              <p className="text-xs text-ink-400">by {listing.sellerName}</p>
            </div>
            <span className="text-sm text-ink-700">{formatMoney(listing.priceKobo, currencyCode)}</span>
            <span className="badge-status-active">{listing.status.toLowerCase()}</span>
            <AdminRemoveListingButton listingId={listing.id} />
          </div>
        ))}
      </div>
    </div>
  );
}
