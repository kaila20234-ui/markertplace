"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function CancelSubscriptionButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleCancel() {
    if (!confirm("Cancel your subscription? You'll keep current benefits until the period ends, then move to Free.")) return;
    setLoading(true);
    await fetch("/api/subscriptions/cancel", { method: "POST" });
    setLoading(false);
    router.refresh();
  }

  return (
    <button onClick={handleCancel} disabled={loading} className="text-xs text-ink-400 hover:text-red-600">
      {loading ? "Cancelling…" : "Cancel subscription"}
    </button>
  );
}
