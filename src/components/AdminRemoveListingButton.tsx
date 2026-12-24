"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AdminRemoveListingButton({ listingId }: { listingId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleRemove() {
    if (!confirm("Remove this listing from the platform?")) return;
    setLoading(true);
    await fetch(`/api/admin/listings/${listingId}/remove`, { method: "POST" });
    setLoading(false);
    router.refresh();
  }

  return (
    <button onClick={handleRemove} disabled={loading} className="btn-ghost btn-sm">
      {loading ? "…" : "Remove"}
    </button>
  );
}
