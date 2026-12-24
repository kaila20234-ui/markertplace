"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function RenewListingButton({ listingId }: { listingId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleRenew() {
    setLoading(true);
    setError(null);
    const res = await fetch(`/api/listings/${listingId}/renew`, { method: "POST" });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json();
      setError(data.error ?? "Couldn't renew.");
      return;
    }
    router.refresh();
  }

  return (
    <span className="flex items-center gap-1.5">
      <button onClick={handleRenew} disabled={loading} className="text-xs text-brass-600 hover:text-brass-700">
        {loading ? "Renewing…" : "Renew"}
      </button>
      {error && <span className="text-xs text-red-600">{error}</span>}
    </span>
  );
}
