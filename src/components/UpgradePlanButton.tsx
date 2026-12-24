"use client";

import { useState } from "react";

export default function UpgradePlanButton({ planId }: { planId: string }) {
  const [loading, setLoading] = useState(false);

  async function handleUpgrade() {
    setLoading(true);
    const res = await fetch("/api/subscriptions/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ planId })
    });
    setLoading(false);
    if (res.ok) {
      const data = await res.json();
      window.location.href = data.authorizationUrl;
    }
  }

  return (
    <button onClick={handleUpgrade} disabled={loading} className="btn-ghost btn-sm mt-4 w-full">
      {loading ? "Redirecting…" : "Choose plan"}
    </button>
  );
}
