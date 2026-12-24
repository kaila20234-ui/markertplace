"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { NIGERIAN_STATES } from "@/lib/nigerian-states";

export default function SignUpForm({ role }: { role: "BUYER" | "SELLER" }) {
  return (
    <Suspense fallback={null}>
      <SignUpFormContent role={role} />
    </Suspense>
  );
}

function SignUpFormContent({ role }: { role: "BUYER" | "SELLER" }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const referralCode = searchParams.get("ref") ?? undefined;
  const [form, setForm] = useState({ name: "", email: "", password: "", phone: "", location: "" });
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const isSeller = role === "SELLER";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!acceptedTerms) {
      setError("You must accept the Terms of Service to continue.");
      return;
    }

    setLoading(true);
    const res = await fetch(isSeller ? "/api/auth/seller-sign-up" : "/api/auth/sign-up", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, referralCode, acceptedTerms })
    });
    setLoading(false);

    if (!res.ok) {
      const data = await res.json();
      setError(data.error?.formErrors?.[0] ?? data.error ?? "Something went wrong.");
      return;
    }

    router.push(isSeller ? "/seller-sign-in" : "/buyer-sign-in");
  }

  return (
    <div className={`max-w-sm mx-auto py-10 ${isSeller ? "seller-sign-up" : "buyer-sign-up"}`}>
      <p className="text-brass-600 text-xs tracking-[0.2em] uppercase mb-2">
        {isSeller ? "Start selling" : "Get started"}
      </p>
      <h1 className="font-display text-2xl text-ink-900 mb-1.5">
        {isSeller ? "Create your seller account" : "Create your buyer account"}
      </h1>
      <p className="text-sm text-ink-500 mb-7 leading-relaxed">
        {isSeller
          ? "Set up your storefront and start listing products. Seller accounts are separate from buyer accounts."
          : "Create an account to save products, message sellers, and manage your purchases."}
      </p>

      {referralCode && isSeller && (
        <p className="text-xs text-brass-700 bg-brass-50 border border-brass-200 rounded-lg px-3 py-2 mb-5">
          You were invited by a seller — you'll both get 2 bonus listing slots once you sign up.
        </p>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="label">{isSeller ? "Full name or business name" : "Full name"}</label>
          <input
            className="input"
            placeholder={isSeller ? "Enter your full name or business name" : "Enter full name"}
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
        </div>
        <div>
          <label className="label">Email</label>
          <input type="email" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
        </div>
        <div>
          <label className="label">Password</label>
          <input type="password" className="input" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
          <p className="text-xs text-ink-400 mt-1">Minimum 8 characters</p>
        </div>
        <div>
          <label className="label">Phone number</label>
          <input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        </div>
        <div>
          <label className="label">Location</label>
          <select className="input" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })}>
            <option value="">Select a state</option>
            {NIGERIAN_STATES.map((state) => (
              <option key={state} value={state}>{state}</option>
            ))}
          </select>
        </div>

        <label className="flex items-start gap-2 text-xs text-ink-500">
          <input
            type="checkbox"
            checked={acceptedTerms}
            onChange={(e) => setAcceptedTerms(e.target.checked)}
            className="mt-0.5"
          />
          <span>
            I agree to the{" "}
            <Link href="/terms" target="_blank" className="underline text-ink-700">Terms of Service</Link>
            {" "}and{" "}
            <Link href="/privacy" target="_blank" className="underline text-ink-700">Privacy Policy</Link>.
          </span>
        </label>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <button type="submit" disabled={loading} className="btn-primary w-full">
          {loading ? "Creating account…" : isSeller ? "Create seller account" : "Create buyer account"}
        </button>
      </form>

      <p className="text-sm text-ink-500 mt-6 text-center">
        Already have an account?{" "}
        <Link href={isSeller ? "/seller-sign-in" : "/buyer-sign-in"} className="text-ink-900 underline">Sign in</Link>
      </p>
      <p className="text-sm text-ink-500 mt-3 text-center">
        {isSeller ? "Looking to shop instead? " : "Want to sell? "}
        <Link href={isSeller ? "/sign-up" : "/seller-sign-up"} className="text-ink-900 underline">
          {isSeller ? "Create a buyer account" : "Create a seller account"}
        </Link>
      </p>
    </div>
  );
}
