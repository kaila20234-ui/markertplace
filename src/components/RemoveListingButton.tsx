"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function RemoveListingButton({ listingId }: { listingId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleRemove() {
    if (!confirm("Remove this listing? It will no longer be visible to buyers.")) return;
    setLoading(true);
    await fetch(`/api/listings/${listingId}`, { method: "DELETE" });
    setLoading(false);
    router.refresh();
  }

  return (
    <button onClick={handleRemove} disabled={loading} className="text-xs text-ink-400 hover:text-red-600">
      {loading ? "Removing…" : "Remove"}
    </button>
  );
}
