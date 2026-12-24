"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function RequestBalanceButton({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleRequest() {
    setLoading(true);
    const res = await fetch(`/api/seller/orders/${orderId}/request-balance`, { method: "POST" });
    setLoading(false);
    if (res.ok) {
      setSent(true);
      router.refresh();
    }
  }

  if (sent) return <span className="text-xs text-ink-400">Balance request sent</span>;

  return (
    <button onClick={handleRequest} disabled={loading} className="btn-ghost btn-sm">
      {loading ? "Sending…" : "Request balance payment"}
    </button>
  );
}
