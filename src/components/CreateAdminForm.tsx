"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function CreateAdminForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const response = await fetch("/api/manager/admins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password })
      });
      const result = await response.json();
      if (!response.ok) {
        const message = typeof result.error === "string" ? result.error : "Check the name, email, and password and try again.";
        setError(message);
        return;
      }

      setName("");
      setEmail("");
      setPassword("");
      router.refresh();
    } catch {
      setError("Couldn't create the admin account. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="card mb-6 max-w-xl space-y-4 p-5">
      <div>
        <h2 className="font-display text-base text-ink-900">Create administrator</h2>
        <p className="mt-1 text-xs text-ink-500">The new admin can manage the full platform. Give them their initial password securely.</p>
      </div>
      <div>
        <label className="label" htmlFor="admin-name">Full name</label>
        <input id="admin-name" className="input" value={name} onChange={(event) => setName(event.target.value)} minLength={2} maxLength={100} required />
      </div>
      <div>
        <label className="label" htmlFor="admin-email">Email</label>
        <input id="admin-email" className="input" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
      </div>
      <div>
        <label className="label" htmlFor="admin-password">Initial password</label>
        <input id="admin-password" className="input" type="password" autoComplete="new-password" minLength={12} maxLength={128} value={password} onChange={(event) => setPassword(event.target.value)} required />
        <p className="mt-1 text-[11px] text-ink-400">Use at least 12 characters.</p>
      </div>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      <button type="submit" disabled={loading} className="btn-primary">
        {loading ? "Creating…" : "Create admin"}
      </button>
    </form>
  );
}
