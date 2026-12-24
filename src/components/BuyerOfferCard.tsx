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
  expiresAt: string;
  redeemedAt: string | null;
  listingTitle: string;
  listingSlug: string;
  listingImageUrl?: string;
  listingPriceKobo: number;
};

export default function BuyerOfferCard({ offer, currencyCode }: { offer: Offer; currencyCode: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function respondToCounter(decision: "accept" | "reject") {
    setLoading(true);
    await fetch(`/api/offers/${offer.id}/buyer-respond`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ decision })
    });
    setLoading(false);
    router.refresh();
  }

  const statusLabel: Record<string, string> = {
    PENDING: "Waiting for seller",
    ACCEPTED: "Accepted — ready to buy",
    COUNTERED: "Seller countered",
    REJECTED: "Declined",
    EXPIRED: "Expired"
  };

  return (
    <div className="card p-3.5 flex items-center gap-3">
      <div className="h-14 w-14 bg-ink-50 rounded-lg relative overflow-hidden shrink-0">
        {offer.listingImageUrl && <Image src={offer.listingImageUrl} alt="" fill className="object-cover" />}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm text-ink-800 truncate">{offer.listingTitle}</p>
        <p className="text-xs text-ink-400">
          Listed at {formatMoney(offer.listingPriceKobo, currencyCode)} · You offered{" "}
          {formatMoney(offer.offerAmountKobo, currencyCode)}
        </p>
        {offer.status === "COUNTERED" && offer.counterAmountKobo && (
          <p className="text-xs text-brass-700 mt-0.5">
            Seller countered at {formatMoney(offer.counterAmountKobo, currencyCode)}
          </p>
        )}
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

      {offer.status === "COUNTERED" && (
        <div className="flex gap-1.5 shrink-0">
          <button onClick={() => respondToCounter("reject")} disabled={loading} className="btn-ghost btn-sm">
            Decline
          </button>
          <button onClick={() => respondToCounter("accept")} disabled={loading} className="btn-primary btn-sm">
            Accept
          </button>
        </div>
      )}

      {offer.status === "ACCEPTED" && !offer.redeemedAt && (
        <a href={`/listings/${offer.listingSlug}?offerId=${offer.id}`} className="btn-accent btn-sm shrink-0">
          Buy now
        </a>
      )}
    </div>
  );
}
