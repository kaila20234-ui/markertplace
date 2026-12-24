"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function ConfirmDeliveryButton({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleConfirm() {
    setLoading(true);
    const res = await fetch(`/api/orders/${orderId}/confirm-delivery`, { method: "POST" });
    setLoading(false);
    if (res.ok) router.refresh();
  }

  return (
    <button onClick={handleConfirm} disabled={loading} className="btn-accent">
      {loading ? "Confirming…" : "Confirm delivery & release payment"}
    </button>
  );
}
