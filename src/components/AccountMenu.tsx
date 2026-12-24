"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { signOut } from "next-auth/react";

export default function AccountMenu({
  userName,
  isAdmin,
  role
}: {
  userName: string;
  isAdmin: boolean;
  role?: "BUYER" | "SELLER" | "ADMIN";
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="h-8 w-8 rounded-full bg-ink-800 text-canvas flex items-center justify-center font-display text-sm"
        aria-label="Account menu"
      >
        {userName.charAt(0).toUpperCase()}
      </button>

      {open && (
        <div className="absolute right-0 top-10 w-48 card p-1.5 z-40">
          <p className="px-2.5 py-1.5 text-xs text-ink-400 truncate">{userName}</p>
          {role === "SELLER" && (
            <MenuLink href="/dashboard/seller" onClick={() => setOpen(false)}>
              Seller dashboard
            </MenuLink>
          )}
          {role === "BUYER" && (
            <MenuLink href="/dashboard/buyer" onClick={() => setOpen(false)}>
              Buyer dashboard
            </MenuLink>
          )}
          <MenuLink href="/orders" onClick={() => setOpen(false)}>
            {role === "SELLER" ? "Past purchases" : "Your orders"}
          </MenuLink>
          {role === "BUYER" && (
            <>
              <MenuLink href="/wishlist" onClick={() => setOpen(false)}>Wishlist</MenuLink>
              <MenuLink href="/offers" onClick={() => setOpen(false)}>Your offers</MenuLink>
            </>
          )}
          <MenuLink href="/account/security" onClick={() => setOpen(false)}>
            Account security
          </MenuLink>
          {isAdmin && (
            <MenuLink href="/dashboard/admin" onClick={() => setOpen(false)}>
              Admin panel
            </MenuLink>
          )}
          <button
            onClick={() => signOut({ callbackUrl: "/" })}
            className="w-full text-left px-2.5 py-1.5 text-sm text-ink-600 hover:bg-ink-50 rounded-lg"
          >
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}

function MenuLink({ href, onClick, children }: { href: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <Link href={href} onClick={onClick} className="block px-2.5 py-1.5 text-sm text-ink-600 hover:bg-ink-50 rounded-lg">
      {children}
    </Link>
  );
}
