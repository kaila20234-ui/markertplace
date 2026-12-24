"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function ReturnRequestButton({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit() {
    setLoading(true);
    await fetch(`/api/orders/${orderId}/return-request`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason })
    });
    setLoading(false);
    setOpen(false);
    router.refresh();
  }

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="text-xs text-ink-400 hover:text-brass-600 mt-2 block">
        Changed your mind? Request a return
      </button>
    );
  }

  return (
    <div className="mt-3 card p-3.5 bg-ink-50">
      <label className="label">Why would you like to return this?</label>
      <textarea className="input mb-2" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} />
      <div className="flex gap-2">
        <button onClick={() => setOpen(false)} className="btn-ghost btn-sm">Cancel</button>
        <button onClick={handleSubmit} disabled={loading || !reason.trim()} className="btn-primary btn-sm">
          {loading ? "Submitting…" : "Request return"}
        </button>
      </div>
    </div>
  );
}
