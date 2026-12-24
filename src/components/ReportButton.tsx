"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const REASONS = ["Scam or fraud", "Prohibited item", "Misleading listing", "Offensive content", "Other"];

export default function ReportButton({
  targetListingId,
  targetUserId
}: {
  targetListingId?: string;
  targetUserId?: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState(REASONS[0]);
  const [details, setDetails] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSubmit() {
    setLoading(true);
    const res = await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ targetListingId, targetUserId, reason, details })
    });
    setLoading(false);
    if (res.status === 401) {
      router.push("/sign-in");
      return;
    }
    if (res.ok) setSent(true);
  }

  if (sent) {
    return <p className="text-xs text-ink-400 mt-3">Thanks — our team will review this shortly.</p>;
  }

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="text-xs text-ink-400 hover:text-red-600 mt-3">
        Report this {targetListingId ? "listing" : "seller"}
      </button>
    );
  }

  return (
    <div className="mt-3 card p-3.5 bg-ink-50">
      <label className="label">Reason</label>
      <select className="input mb-2" value={reason} onChange={(e) => setReason(e.target.value)}>
        {REASONS.map((r) => (
          <option key={r} value={r}>
            {r}
          </option>
        ))}
      </select>
      <label className="label">Details (optional)</label>
      <textarea
        className="input mb-2"
        rows={3}
        value={details}
        onChange={(e) => setDetails(e.target.value)}
        placeholder="Anything else we should know"
      />
      <div className="flex gap-2">
        <button onClick={() => setOpen(false)} className="btn-ghost btn-sm">
          Cancel
        </button>
        <button onClick={handleSubmit} disabled={loading} className="btn-primary btn-sm">
          {loading ? "Sending…" : "Submit report"}
        </button>
      </div>
    </div>
  );
}
