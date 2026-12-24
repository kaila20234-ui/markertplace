"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type GroupBuy = {
  id: string;
  targetQuantity: number;
  discountPercent: number;
  status: string;
  expiresAt: string;
  participants: { buyerId: string }[];
} | null;

export default function GroupBuyPanel({ listingId, currentUserId }: { listingId: string; currentUserId?: string }) {
  const router = useRouter();
  const [groupBuy, setGroupBuy] = useState<GroupBuy>(null);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    fetch(`/api/listings/${listingId}/group-buy`)
      .then((res) => res.json())
      .then((data) => {
        setGroupBuy(data);
        setLoaded(true);
      });
  }, [listingId]);

  async function handleJoin() {
    if (!groupBuy) return;
    setLoading(true);
    const res = await fetch(`/api/group-buys/${groupBuy.id}/join`, { method: "POST" });
    setLoading(false);
    if (res.status === 401) {
      router.push("/sign-in");
      return;
    }
    if (res.ok) {
      const data = await res.json();
      setGroupBuy((prev) =>
        prev
          ? {
              ...prev,
              participants: [...prev.participants, { buyerId: currentUserId ?? "" }],
              status: data.unlocked ? "UNLOCKED" : prev.status
            }
          : prev
      );
    }
  }

  if (!loaded || !groupBuy) return null;

  const joined = currentUserId && groupBuy.participants.some((p) => p.buyerId === currentUserId);
  const progress = Math.min(100, (groupBuy.participants.length / groupBuy.targetQuantity) * 100);

  return (
    <div className="mt-4 card p-4 bg-brass-50 border-brass-200">
      <div className="flex items-center justify-between mb-2">
        <p className="text-sm text-brass-700 font-medium">
          Group buy: {groupBuy.discountPercent}% off if {groupBuy.targetQuantity} people join
        </p>
        {groupBuy.status === "UNLOCKED" && <span className="badge-status-active">Unlocked!</span>}
      </div>
      <div className="h-2 bg-white rounded-full overflow-hidden mb-2">
        <div className="h-full bg-brass-400" style={{ width: `${progress}%` }} />
      </div>
      <p className="text-xs text-brass-600 mb-3">
        {groupBuy.participants.length} of {groupBuy.targetQuantity} joined
        {groupBuy.status === "OPEN" && ` · ends ${new Date(groupBuy.expiresAt).toLocaleDateString()}`}
      </p>
      {groupBuy.status === "OPEN" && !joined && (
        <button onClick={handleJoin} disabled={loading} className="btn-accent btn-sm w-full">
          {loading ? "Joining…" : "Join this group buy"}
        </button>
      )}
      {joined && groupBuy.status === "OPEN" && (
        <p className="text-xs text-brass-700">You're in — share this listing to help unlock the discount.</p>
      )}
      {groupBuy.status === "UNLOCKED" && (
        <p className="text-xs text-brass-700">Unlocked! Buy now above to get the discounted price.</p>
      )}
    </div>
  );
}
