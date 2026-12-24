"use client";

import { useState } from "react";
import Link from "next/link";
import { formatMoney } from "@/lib/currency";
import { useCurrency } from "@/lib/currency-context";

type SavedSearchRow = { id: string; query: string | null; location: string | null; maxPriceKobo: number | null };

export default function SavedSearchList({ searches: initial }: { searches: SavedSearchRow[] }) {
  const [searches, setSearches] = useState(initial);
  const { currencyCode } = useCurrency();

  async function remove(id: string) {
    await fetch(`/api/saved-searches/${id}`, { method: "DELETE" });
    setSearches((prev) => prev.filter((s) => s.id !== id));
  }

  if (searches.length === 0) {
    return (
      <p className="text-sm text-ink-400 py-10 text-center">
        No saved searches yet. <Link href="/search" className="underline text-ink-700">Search for something</Link> and save it.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      {searches.map((s) => (
        <div key={s.id} className="card p-3.5 flex items-center justify-between">
          <div className="text-sm text-ink-800">
            {s.query && <span>"{s.query}"</span>}
            {s.location && <span>{s.query ? " · " : ""}{s.location}</span>}
            {s.maxPriceKobo && <span> · under {formatMoney(s.maxPriceKobo, currencyCode)}</span>}
            {!s.query && !s.location && !s.maxPriceKobo && <span className="text-ink-400">All listings</span>}
          </div>
          <button onClick={() => remove(s.id)} className="text-xs text-ink-400 hover:text-red-600">
            Remove
          </button>
        </div>
      ))}
    </div>
  );
}
