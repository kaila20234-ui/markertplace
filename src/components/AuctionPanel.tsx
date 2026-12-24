"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Pusher from "pusher-js";
import { useCurrency } from "@/lib/currency-context";

type Bid = { id: string; amountKobo: number; createdAt: string; bidder: { name: string } };

export default function AuctionPanel({
  listingId,
  startingBidKobo,
  minBidIncrementKobo,
  auctionEndsAt,
  auctionClosed,
  isOwnListing
}: {
  listingId: string;
  startingBidKobo: number;
  minBidIncrementKobo: number;
  auctionEndsAt: string;
  auctionClosed: boolean;
  isOwnListing: boolean;
}) {
  const router = useRouter();
  const { format } = useCurrency();
  const [bids, setBids] = useState<Bid[]>([]);
  const [bidAmount, setBidAmount] = useState("");
  const [remaining, setRemaining] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const highBid = bids[0]?.amountKobo ?? startingBidKobo;
  const minNextBid = bids.length > 0 ? highBid + minBidIncrementKobo : highBid;
  const ended = auctionClosed || new Date(auctionEndsAt) < new Date();

  useEffect(() => {
    fetch(`/api/listings/${listingId}/bids`)
      .then((res) => res.json())
      .then(setBids);

    if (!process.env.NEXT_PUBLIC_PUSHER_KEY) return;
    const pusher = new Pusher(process.env.NEXT_PUBLIC_PUSHER_KEY, {
      cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER || "mt1"
    });
    const channel = pusher.subscribe(`listing-auction-${listingId}`);
    channel.bind("new-bid", (bid: Bid) => setBids((prev) => [bid, ...prev]));
    return () => {
      pusher.unsubscribe(`listing-auction-${listingId}`);
      pusher.disconnect();
    };
  }, [listingId]);

  useEffect(() => {
    function tick() {
      const diff = new Date(auctionEndsAt).getTime() - Date.now();
      if (diff <= 0) {
        setRemaining("Ended");
        return;
      }
      const hours = Math.floor(diff / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      setRemaining(hours > 0 ? `${hours}h ${minutes}m left` : `${minutes}m left`);
    }
    tick();
    const interval = setInterval(tick, 30000);
    return () => clearInterval(interval);
  }, [auctionEndsAt]);

  async function handleBid(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const amountKobo = Math.round(Number(bidAmount) * 100);
    if (!amountKobo || amountKobo < minNextBid) {
      setError(`Bid at least ${format(minNextBid)}.`);
      return;
    }
    setLoading(true);
    const res = await fetch(`/api/listings/${listingId}/bids`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amountKobo })
    });
    setLoading(false);
    if (res.status === 401) {
      router.push("/sign-in");
      return;
    }
    if (!res.ok) {
      const data = await res.json();
      setError(data.error ?? "Couldn't place that bid.");
      return;
    }
    setBidAmount("");
  }

  return (
    <div className="mt-6 card p-4">
      <div className="flex items-center justify-between mb-3">
        <div>
          <p className="text-xs text-ink-400">{bids.length > 0 ? "Current bid" : "Starting bid"}</p>
          <p className="font-display text-2xl text-ink-900">{format(highBid)}</p>
        </div>
        <span className={`badge ${ended ? "bg-ink-50 text-ink-500" : "bg-brass-50 text-brass-700"}`}>
          {ended ? "Auction ended" : remaining}
        </span>
      </div>

      {!ended && !isOwnListing && (
        <form onSubmit={handleBid} className="flex gap-2 mb-3">
          <input
            type="number"
            className="input"
            placeholder={`Min ${format(minNextBid)}`}
            value={bidAmount}
            onChange={(e) => setBidAmount(e.target.value)}
          />
          <button type="submit" disabled={loading} className="btn-accent shrink-0">
            {loading ? "Bidding…" : "Place bid"}
          </button>
        </form>
      )}
      {isOwnListing && <p className="text-xs text-ink-400 mb-3">You can't bid on your own auction.</p>}
      {error && <p className="text-xs text-red-600 mb-3">{error}</p>}

      <p className="text-xs text-ink-400 mb-1.5">{bids.length} bid{bids.length !== 1 ? "s" : ""}</p>
      <div className="space-y-1 max-h-32 overflow-y-auto">
        {bids.slice(0, 8).map((bid) => (
          <div key={bid.id} className="flex justify-between text-xs text-ink-500">
            <span>{bid.bidder.name}</span>
            <span>{format(bid.amountKobo)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
