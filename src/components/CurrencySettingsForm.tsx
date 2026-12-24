"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const COMMON_CURRENCIES = ["NGN", "USD", "GBP", "EUR", "GHS", "KES", "ZAR"];

export default function CurrencySettingsForm({ currentCode }: { currentCode: string }) {
  const router = useRouter();
  const [code, setCode] = useState(currentCode);
  const [status, setStatus] = useState<"idle" | "saving" | "saved">("idle");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("saving");
    await fetch("/api/admin/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currencyCode: code })
    });
    setStatus("saved");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="flex items-end gap-2">
      <div className="flex-1">
        <label className="label">Currency code</label>
        <select className="input" value={code} onChange={(e) => setCode(e.target.value)}>
          {COMMON_CURRENCIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>
      <button type="submit" className="btn-primary btn-sm">
        {status === "saving" ? "Saving…" : status === "saved" ? "Saved" : "Save"}
      </button>
    </form>
  );
}
