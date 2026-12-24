"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import { useCart } from "@/lib/cart-context";
import AccountMenu from "@/components/AccountMenu";

export default function WhiteLabelHeader({ sellerName }: { sellerName: string }) {
  const { items } = useCart();
  const { data: session, status } = useSession();
  const cartCount = items.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <header className="border-b border-ink-100 bg-surface/90 backdrop-blur sticky top-0 z-30">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex items-center gap-4">
        <Link href="/" className="font-display text-xl text-ink-900">
          {sellerName}
        </Link>
        <nav className="flex items-center gap-4 text-sm ml-auto">
          <Link href="/cart" className="relative text-ink-600 hover:text-ink-900">
            Cart
            {cartCount > 0 && (
              <span className="absolute -top-2 -right-3 bg-brass-400 text-ink-900 text-[10px] rounded-full h-4 w-4 flex items-center justify-center font-medium">
                {cartCount}
              </span>
            )}
          </Link>
          {status === "authenticated" ? (
            <AccountMenu
              userName={session.user?.name ?? "Account"}
              isAdmin={Boolean((session.user as any)?.isAdmin)}
              role={(session.user as any)?.role}
            />
          ) : (
            <Link href="/sign-in" className="btn-primary btn-sm">
              Sign in
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
