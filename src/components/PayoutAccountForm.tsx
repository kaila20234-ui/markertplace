"use client";

import { useState } from "react";

export default function PayoutAccountForm() {
  const [form, setForm] = useState({ bankCode: "", accountNumber: "" });
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("saving");
    const res = await fetch("/api/seller/payout-account", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form)
    });
    setStatus(res.ok ? "saved" : "error");
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="label">Bank code</label>
        <input
          className="input"
          placeholder="e.g. 058 for GTBank"
          value={form.bankCode}
          onChange={(e) => setForm({ ...form, bankCode: e.target.value })}
          required
        />
        <p className="text-xs text-ink-400 mt-1">
          Look up your bank's code from the Paystack bank list.
        </p>
      </div>
      <div>
        <label className="label">Account number</label>
        <input
          className="input"
          value={form.accountNumber}
          onChange={(e) => setForm({ ...form, accountNumber: e.target.value })}
          required
        />
      </div>

      {status === "saved" && <p className="text-sm text-ink-600">Payout account saved.</p>}
      {status === "error" && <p className="text-sm text-red-600">Couldn't save — check the details and try again.</p>}

      <button type="submit" disabled={status === "saving"} className="btn-primary w-full">
        {status === "saving" ? "Saving…" : "Save payout account"}
      </button>
    </form>
  );
}
