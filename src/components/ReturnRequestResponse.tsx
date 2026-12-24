"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function ReturnRequestResponse({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState<"approve" | "decline" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function respond(decision: "approve" | "decline") {
    setLoading(decision);
    setError(null);
    const res = await fetch(`/api/seller/orders/${orderId}/return-request/respond`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ decision, sellerNote: note.trim() || undefined })
    });
    setLoading(null);
    if (!res.ok) {
      const data = await res.json();
      setError(data.error ?? "Couldn't process that.");
      return;
    }
    router.refresh();
  }

  return (
    <div className="mt-3">
      <input
        className="input mb-2"
        placeholder="Optional note to the buyer"
        value={note}
        onChange={(e) => setNote(e.target.value)}
      />
      {error && <p className="text-xs text-red-600 mb-2">{error}</p>}
      <div className="flex gap-2">
        <button onClick={() => respond("decline")} disabled={loading !== null} className="btn-ghost btn-sm">
          {loading === "decline" ? "…" : "Decline"}
        </button>
        <button onClick={() => respond("approve")} disabled={loading !== null} className="btn-primary btn-sm">
          {loading === "approve" ? "…" : "Approve & refund"}
        </button>
      </div>
    </div>
  );
}
