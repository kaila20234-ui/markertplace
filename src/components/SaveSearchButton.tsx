"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";

export default function SaveSearchButton({
  query,
  categoryId,
  location
}: {
  query?: string;
  categoryId?: string;
  location?: string;
}) {
  const router = useRouter();
  const { data: session, status: sessionStatus } = useSession();
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "buyer-only" | "error">("idle");

  async function handleSave() {
    if (sessionStatus === "unauthenticated") {
      router.push("/buyer-sign-in");
      return;
    }

    if (sessionStatus === "loading") return;

    if ((session?.user as any)?.role !== "BUYER") {
      setStatus("buyer-only");
      return;
    }

    setStatus("saving");
    try {
      const res = await fetch("/api/saved-searches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, categoryId, location })
      });

      if (res.status === 401) {
        router.push("/buyer-sign-in");
        setStatus("idle");
      } else if (res.status === 403) {
        setStatus("buyer-only");
      } else if (res.ok) {
        setStatus("saved");
      } else {
        setStatus("error");
      }
    } catch (error) {
      console.error("Could not save search", error);
      setStatus("error");
    }
  }

  return (
    <button
      onClick={handleSave}
      disabled={sessionStatus === "loading" || status === "saving" || status === "saved" || status === "buyer-only"}
      className="btn-ghost btn-sm"
    >
      {status === "saved"
        ? "Saved ✓ We'll email you new matches"
        : status === "saving"
          ? "Saving…"
          : status === "buyer-only"
            ? "Saved searches are for buyer accounts"
            : status === "error"
              ? "Could not save search. Try again"
              : "Alert me on new matches"}
    </button>
  );
}
