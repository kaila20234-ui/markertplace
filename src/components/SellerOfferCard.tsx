"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { formatMoney } from "@/lib/currency";

type Offer = {
  id: string;
  status: string;
  offerAmountKobo: number;
  counterAmountKobo: number | null;
  buyerName: string;
  listingTitle: string;
  listingPriceKobo: number;
  listingImageUrl?: string;
};

export default function SellerOfferCard({ offer, currencyCode }: { offer: Offer; currencyCode: string }) {
  const router = useRouter();
  const [countering, setCountering] = useState(false);
  const [counterAmount, setCounterAmount] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function respond(decision: "accept" | "reject" | "counter") {
    setLoading(true);
    setError(null);
    const res = await fetch(`/api/offers/${offer.id}/respond`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        decision,
        ...(decision === "counter" && { counterAmountKobo: Math.round(Number(counterAmount) * 100) })
      })
    });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json();
      setError(data.error ?? "Couldn't respond to this offer.");
      return;
    }
    setCountering(false);
    router.refresh();
  }

  const statusLabel: Record<string, string> = {
    PENDING: "Awaiting your response",
    ACCEPTED: "Accepted",
    COUNTERED: "You countered",
    REJECTED: "Declined",
    EXPIRED: "Expired"
  };

  return (
    <div className="card p-3.5">
      <div className="flex items-center gap-3">
        <div className="h-14 w-14 bg-ink-50 rounded-lg relative overflow-hidden shrink-0">
          {offer.listingImageUrl && <Image src={offer.listingImageUrl} alt="" fill className="object-cover" />}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm text-ink-800 truncate">{offer.listingTitle}</p>
          <p className="text-xs text-ink-400">
            {offer.buyerName} offered {formatMoney(offer.offerAmountKobo, currencyCode)} on a{" "}
            {formatMoney(offer.listingPriceKobo, currencyCode)} listing
          </p>
        </div>
        <span
          className={
            offer.status === "ACCEPTED"
              ? "badge-status-active"
              : offer.status === "REJECTED" || offer.status === "EXPIRED"
                ? "badge-status-danger"
                : "badge-status-pending"
          }
        >
          {statusLabel[offer.status] ?? offer.status.toLowerCase()}
        </span>
      </div>

      {offer.status === "PENDING" && !countering && (
        <div className="flex gap-2 mt-3">
          <button onClick={() => respond("reject")} disabled={loading} className="btn-ghost btn-sm">
            Decline
          </button>
          <button onClick={() => setCountering(true)} disabled={loading} className="btn-ghost btn-sm">
            Counter
          </button>
          <button onClick={() => respond("accept")} disabled={loading} className="btn-primary btn-sm">
            Accept
          </button>
        </div>
      )}

      {countering && (
        <div className="flex items-center gap-2 mt-3">
          <input
            type="number"
            className="input w-32"
            placeholder="Your price"
            value={counterAmount}
            onChange={(e) => setCounterAmount(e.target.value)}
          />
          <button onClick={() => setCountering(false)} className="btn-ghost btn-sm">
            Cancel
          </button>
          <button onClick={() => respond("counter")} disabled={loading || !counterAmount} className="btn-primary btn-sm">
            Send counter
          </button>
        </div>
      )}

      {error && <p className="text-xs text-red-600 mt-2">{error}</p>}
    </div>
  );
}
