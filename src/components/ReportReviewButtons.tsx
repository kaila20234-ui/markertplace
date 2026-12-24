"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function ReportReviewButtons({ reportId }: { reportId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState<"action" | "dismiss" | null>(null);

  async function review(decision: "action" | "dismiss") {
    setLoading(decision);
    await fetch(`/api/reports/${reportId}/review`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ decision })
    });
    setLoading(null);
    router.refresh();
  }

  return (
    <div className="flex gap-2 mt-2">
      <button onClick={() => review("dismiss")} disabled={loading !== null} className="btn-ghost btn-sm">
        {loading === "dismiss" ? "…" : "Dismiss"}
      </button>
      <button onClick={() => review("action")} disabled={loading !== null} className="btn-primary btn-sm">
        {loading === "action" ? "…" : "Take action"}
      </button>
    </div>
  );
}
