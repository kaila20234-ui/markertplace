"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function WishlistButton({ listingId }: { listingId: string }) {
  const router = useRouter();
  const [wishlisted, setWishlisted] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`/api/wishlist/${listingId}`)
      .then((res) => res.json())
      .then((data) => setWishlisted(data.wishlisted));
  }, [listingId]);

  async function handleToggle() {
    setLoading(true);
    const res = await fetch(`/api/wishlist/${listingId}`, { method: "POST" });
    setLoading(false);
    if (res.status === 401) {
      router.push("/sign-in");
      return;
    }
    const data = await res.json();
    setWishlisted(data.wishlisted);
  }

  return (
    <button
      onClick={handleToggle}
      disabled={loading}
      aria-pressed={wishlisted}
      aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
      className={`h-9 w-9 shrink-0 rounded-full border flex items-center justify-center transition-colors ${
        wishlisted ? "bg-brass-50 border-brass-300 text-brass-600" : "border-ink-200 text-ink-400 hover:text-ink-700"
      }`}
    >
      {wishlisted ? "♥" : "♡"}
    </button>
  );
}
