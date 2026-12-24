"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function DisputeResolutionButtons({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState<"release" | "refund" | null>(null);

  async function resolve(decision: "release" | "refund") {
    setLoading(decision);
    await fetch(`/api/admin/disputes/${orderId}/resolve`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ decision })
    });
    setLoading(null);
    router.refresh();
  }

  return (
    <div className="flex gap-2">
      <button onClick={() => resolve("refund")} disabled={loading !== null} className="btn-ghost btn-sm">
        {loading === "refund" ? "…" : "Refund buyer"}
      </button>
      <button onClick={() => resolve("release")} disabled={loading !== null} className="btn-accent btn-sm">
        {loading === "release" ? "…" : "Release to seller"}
      </button>
    </div>
  );
}
