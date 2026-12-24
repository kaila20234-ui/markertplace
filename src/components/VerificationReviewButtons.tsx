"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function VerificationReviewButtons({ documentId }: { documentId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState<"approve" | "reject" | null>(null);

  async function review(decision: "approve" | "reject") {
    setLoading(decision);
    await fetch(`/api/admin/verifications/${documentId}/review`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ decision })
    });
    setLoading(null);
    router.refresh();
  }

  return (
    <div className="flex gap-2 shrink-0">
      <button onClick={() => review("reject")} disabled={loading !== null} className="btn-ghost btn-sm">
        {loading === "reject" ? "…" : "Reject"}
      </button>
      <button onClick={() => review("approve")} disabled={loading !== null} className="btn-accent btn-sm">
        {loading === "approve" ? "…" : "Approve"}
      </button>
    </div>
  );
}
