"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function FollowStoreButton({ sellerId }: { sellerId: string }) {
  const router = useRouter();
  const [following, setFollowing] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`/api/store-follow/${sellerId}`)
      .then((res) => res.json())
      .then((data) => setFollowing(data.following));
  }, [sellerId]);

  async function handleToggle() {
    setLoading(true);
    const res = await fetch(`/api/store-follow/${sellerId}`, { method: "POST" });
    setLoading(false);
    if (res.status === 401) {
      router.push("/sign-in");
      return;
    }
    const data = await res.json();
    setFollowing(data.following);
  }

  return (
    <button onClick={handleToggle} disabled={loading} className={following ? "btn-ghost btn-sm" : "btn-accent btn-sm"}>
      {following ? "Following ✓" : "Follow store"}
    </button>
  );
}
