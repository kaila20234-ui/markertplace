"use client";

import { useState } from "react";
import { getSession, signIn, signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function SignInForm({
  callbackUrl,
  showSignUp = true,
  isAdmin = false,
  accountRole
}: {
  callbackUrl: string;
  showSignUp?: boolean;
  isAdmin?: boolean;
  accountRole?: "BUYER" | "SELLER" | "MANAGER";
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [needsOtp, setNeedsOtp] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const res = await signIn("credentials", { email, password, otp, redirect: false });

    setLoading(false);

    if (res?.error === "2FA_REQUIRED") {
      setNeedsOtp(true);
      return;
    }
    if (res?.error === "2FA_INVALID") {
      setError("That authenticator code isn't right.");
      return;
    }
    if (res?.error) {
      setError("That email or password isn't right.");
      return;
    }

    if (accountRole) {
      const session = await getSession();
      if ((session?.user as any)?.role !== accountRole) {
        await signOut({ redirect: false });
        const accountName = accountRole === "SELLER" ? "seller" : accountRole === "MANAGER" ? "manager" : "buyer";
        setError(`This is the ${accountName} sign-in. Use the other account's sign-in page.`);
        return;
      }
    }

    router.push(callbackUrl);
  }

  return (
    <div className={`max-w-sm mx-auto py-10 ${isAdmin ? "admin-sign-in" : ""}`}>
      <p className="text-brass-600 text-xs tracking-[0.2em] uppercase mb-2">
        {isAdmin ? "TrustCart administration" : accountRole ? `${accountRole.toLowerCase()} account` : "Welcome back"}
      </p>
      <h1 className="font-display text-2xl text-ink-900 mb-7">Sign in</h1>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="label">Email</label>
          <input
            type={showSignUp ? "email" : "text"}
            inputMode="email"
            autoComplete="username"
            className="input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={needsOtp}
            required
          />
        </div>
        <div>
          <label className="label">Password</label>
          <input
            type="password"
            className="input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={needsOtp}
            required
          />
        </div>

        {needsOtp && (
          <div>
            <label className="label">Authenticator code</label>
            <input
              className="input"
              inputMode="numeric"
              maxLength={6}
              placeholder="6-digit code"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              autoFocus
              required
            />
            <p className="text-xs text-ink-400 mt-1">
              Enter the code from your authenticator app.
            </p>
          </div>
        )}

        {error && <p className="text-sm text-red-600">{error}</p>}

        <button type="submit" disabled={loading} className="btn-primary w-full">
          {loading ? "Signing in…" : needsOtp ? "Verify and sign in" : "Sign in"}
        </button>
      </form>

      {showSignUp && (
        <div className="text-sm text-ink-500 mt-6 text-center space-y-2">
          {accountRole ? (
            <>
              <p>
                Wrong account type?{" "}
                <Link
                  href={accountRole === "BUYER" ? "/seller-sign-in" : "/buyer-sign-in"}
                  className="text-ink-900 underline"
                >
                  Sign in as {accountRole === "BUYER" ? "seller" : "buyer"}
                </Link>
              </p>
              <p>
                New here?{" "}
                <Link href={accountRole === "BUYER" ? "/sign-up" : "/seller-sign-up"} className="text-ink-900 underline">
                  Create a {accountRole.toLowerCase()} account
                </Link>
              </p>
            </>
          ) : (
            <>
              <p>
                Sign in as <Link href="/buyer-sign-in" className="text-ink-900 underline">buyer</Link>
                {" or "}<Link href="/seller-sign-in" className="text-ink-900 underline">seller</Link>
              </p>
              <p>
                New? <Link href="/sign-up" className="text-ink-900 underline">Create a buyer account</Link>
                {" or "}<Link href="/seller-sign-up" className="text-ink-900 underline">create a seller account</Link>
              </p>
            </>
          )}
        </div>
      )}
    </div>
  );
}
