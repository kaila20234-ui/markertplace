"use client";

import { useState } from "react";
import Image from "next/image";

export default function TwoFactorSetup({ initiallyEnabled }: { initiallyEnabled: boolean }) {
  const [enabled, setEnabled] = useState(initiallyEnabled);
  const [step, setStep] = useState<"idle" | "scanning" | "disabling">("idle");
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string | null>(null);
  const [secret, setSecret] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function startSetup() {
    setLoading(true);
    setError(null);
    const res = await fetch("/api/account/2fa/setup", { method: "POST" });
    const data = await res.json();
    setLoading(false);
    setQrCodeDataUrl(data.qrCodeDataUrl);
    setSecret(data.secret);
    setStep("scanning");
  }

  async function confirmSetup(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const res = await fetch("/api/account/2fa/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: code })
    });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json();
      setError(data.error ?? "Couldn't verify that code.");
      return;
    }
    setEnabled(true);
    setStep("idle");
  }

  async function disable(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const res = await fetch("/api/account/2fa/disable", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password })
    });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json();
      setError(data.error ?? "Couldn't disable 2FA.");
      return;
    }
    setEnabled(false);
    setStep("idle");
    setPassword("");
  }

  if (enabled && step !== "disabling") {
    return (
      <div className="card p-5">
        <p className="text-sm text-ink-700 mb-4">✓ Two-factor authentication is on.</p>
        <button onClick={() => setStep("disabling")} className="btn-ghost btn-sm">
          Turn off
        </button>
      </div>
    );
  }

  if (step === "disabling") {
    return (
      <form onSubmit={disable} className="card p-5 space-y-3">
        <p className="text-sm text-ink-700">Enter your password to turn off two-factor authentication.</p>
        <input
          type="password"
          className="input"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Current password"
          required
        />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <div className="flex gap-2">
          <button type="button" onClick={() => setStep("idle")} className="btn-ghost btn-sm">
            Cancel
          </button>
          <button type="submit" disabled={loading} className="btn-primary btn-sm">
            {loading ? "…" : "Turn off 2FA"}
          </button>
        </div>
      </form>
    );
  }

  if (step === "scanning" && qrCodeDataUrl) {
    return (
      <form onSubmit={confirmSetup} className="card p-5 space-y-3">
        <p className="text-sm text-ink-700">Scan this with Google Authenticator, Authy, or a similar app:</p>
        <Image src={qrCodeDataUrl} alt="2FA QR code" width={180} height={180} className="mx-auto" />
        <p className="text-xs text-ink-400 text-center">
          Can't scan? Enter this code manually: <span className="font-mono">{secret}</span>
        </p>
        <input
          className="input"
          inputMode="numeric"
          maxLength={6}
          placeholder="Enter the 6-digit code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          required
        />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button type="submit" disabled={loading} className="btn-accent w-full">
          {loading ? "Verifying…" : "Confirm and enable"}
        </button>
      </form>
    );
  }

  return (
    <div className="card p-5">
      <p className="text-sm text-ink-500 mb-4">
        Two-factor authentication is currently off. Turning it on requires an authenticator
        app code every time you sign in.
      </p>
      <button onClick={startSetup} disabled={loading} className="btn-accent">
        {loading ? "Loading…" : "Set up two-factor authentication"}
      </button>
    </div>
  );
}
