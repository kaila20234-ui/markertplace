"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function SuspendUserButton({ userId, isSuspended }: { userId: string; isSuspended: boolean }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleToggle() {
    setLoading(true);
    await fetch(`/api/admin/users/${userId}/suspend`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ suspend: !isSuspended })
    });
    setLoading(false);
    router.refresh();
  }

  return (
    <button onClick={handleToggle} disabled={loading} className="btn-ghost btn-sm">
      {loading ? "…" : isSuspended ? "Reinstate" : "Suspend"}
    </button>
  );
}
