"use client";

import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import { useCart } from "@/lib/cart-context";
import AccountMenu from "@/components/AccountMenu";

export default function Header() {
  const { items } = useCart();
  const { data: session, status } = useSession();
  const cartCount = items.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <header className="border-b border-ink-100 bg-surface/90 backdrop-blur sticky top-0 z-30">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex items-center gap-4">
        <Link href="/" className="font-display text-xl text-ink-900 shrink-0">
          Marketplace
        </Link>

        <form action="/search" className="flex-1 max-w-xl hidden sm:flex">
          <input
            type="text"
            name="query"
            placeholder="Search products, brands, sellers"
            className="input rounded-full"
          />
        </form>

        <nav className="flex items-center gap-4 text-sm ml-auto">
          <Link href="/gift-cards" className="text-ink-600 hover:text-ink-900 hidden sm:inline">
            Gift cards
          </Link>
          <Link href="/pricing" className="text-ink-600 hover:text-ink-900 hidden sm:inline">
            Pricing
          </Link>
          <Link
            href={session?.user && (session.user as any).role === "SELLER" ? "/dashboard/seller/listings/new" : "/seller-sign-up"}
            className="text-ink-600 hover:text-ink-900 hidden sm:inline"
          >
            {(session?.user as any)?.role === "SELLER" ? "Your storefront" : "Sell on marketplace"}
          </Link>
          <Link href="/cart" className="relative text-ink-600 hover:text-ink-900">
            Cart
            {cartCount > 0 && (
              <span className="absolute -top-2 -right-3 bg-brass-400 text-ink-900 text-[10px] rounded-full h-4 w-4 flex items-center justify-center font-medium">
                {cartCount}
              </span>
            )}
          </Link>
          <Link href="/wishlist" className="text-ink-600 hover:text-ink-900 hidden sm:inline">
            Wishlist
          </Link>
          <Link href="/orders" className="text-ink-600 hover:text-ink-900 hidden sm:inline">
            Orders
          </Link>
          <Link href="/dashboard/messages" className="text-ink-600 hover:text-ink-900 hidden sm:inline">
            Messages
          </Link>

          {status === "authenticated" ? (
            <AccountMenu
              userName={session.user?.name ?? "Account"}
              isAdmin={Boolean((session.user as any)?.isAdmin)}
              role={(session.user as any)?.role}
            />
          ) : status === "loading" ? (
            <span className="h-8 w-16 rounded-full bg-ink-50 animate-pulse" />
          ) : (
            <>
              <div className="hidden sm:flex items-center gap-3">
                <Link href="/buyer-sign-in" className="text-ink-600 hover:text-ink-900">
                  Buyer login
                </Link>
                <Link href="/seller-sign-in" className="text-ink-600 hover:text-ink-900">
                  Seller login
                </Link>
              </div>
              <details className="relative sm:hidden">
                <summary className="list-none cursor-pointer text-sm text-ink-700 hover:text-ink-900">
                  Log in
                </summary>
                <div className="absolute right-0 top-8 z-40 w-44 card p-1.5 shadow-soft">
                  <Link href="/buyer-sign-in" className="block rounded-lg px-2.5 py-2 text-sm text-ink-700 hover:bg-ink-50">
                    Buyer login
                  </Link>
                  <Link href="/seller-sign-in" className="block rounded-lg px-2.5 py-2 text-sm text-ink-700 hover:bg-ink-50">
                    Seller login
                  </Link>
                  <Link href="/seller-sign-up" className="block rounded-lg px-2.5 py-2 text-sm text-ink-700 hover:bg-ink-50">
                    Create seller account
                  </Link>
                </div>
              </details>
              <Link href="/sign-up" className="btn-primary btn-sm">Join</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
