"use client";

import { useRouter } from "next/navigation";
import { useCart } from "@/lib/cart-context";
import { useCurrency } from "@/lib/currency-context";

export default function BuyActions({
  listingId,
  title,
  priceKobo,
  imageUrl,
  sellerId,
  inStock,
  acceptedOffer,
  allowInstallments,
  depositPercent
}: {
  listingId: string;
  title: string;
  priceKobo: number;
  imageUrl?: string;
  sellerId: string;
  inStock: boolean;
  acceptedOffer?: { id: string; amountKobo: number } | null;
  allowInstallments?: boolean;
  depositPercent?: number | null;
}) {
  const router = useRouter();
  const { addItem } = useCart();
  const { format } = useCurrency();

  const effectivePrice = acceptedOffer?.amountKobo ?? priceKobo;
  const depositAmount = depositPercent ? Math.round(effectivePrice * (depositPercent / 100)) : null;

  async function handleMessageSeller() {
    const res = await fetch("/api/conversations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sellerId })
    });
    if (res.status === 401) {
      router.push("/sign-in");
      return;
    }
    const data = await res.json();
    router.push(`/dashboard/messages?conversation=${data.id}`);
  }

  function handleBuyNow() {
    addItem({
      listingId,
      title,
      priceKobo: effectivePrice,
      imageUrl,
      offerId: acceptedOffer?.id,
      allowInstallments: acceptedOffer ? false : allowInstallments,
      depositPercent: acceptedOffer ? null : depositPercent
    });
    router.push("/cart");
  }

  if (acceptedOffer) {
    return (
      <div className="mt-6 space-y-2.5">
        <div className="card p-3 bg-brass-50 border-brass-200 text-sm text-brass-700">
          Your offer of {format(acceptedOffer.amountKobo)} was accepted — this price is locked in for checkout.
        </div>
        <button onClick={handleBuyNow} className="btn-accent w-full">
          Buy now — {format(acceptedOffer.amountKobo)}
        </button>
      </div>
    );
  }

  return (
    <div className="mt-6 space-y-2.5">
      <div className="flex gap-2.5">
        <button
          onClick={() => addItem({ listingId, title, priceKobo, imageUrl, allowInstallments, depositPercent })}
          disabled={!inStock}
          className="btn-ghost flex-1"
        >
          Add to cart
        </button>
        <button onClick={handleMessageSeller} className="btn-ghost flex-1">
          Message seller
        </button>
      </div>
      <button onClick={handleBuyNow} disabled={!inStock} className="btn-accent w-full">
        {inStock ? `Buy now — ${format(priceKobo)}` : "Out of stock"}
      </button>
      {allowInstallments && depositPercent && depositAmount && (
        <p className="text-xs text-ink-500 text-center">
          Or pay in two parts: {format(depositAmount)} deposit now, the rest when the
          seller's ready to ship — choose this in your cart.
        </p>
      )}
      <p className="text-xs text-ink-400 text-center">
        Your payment is held safely in escrow until you confirm delivery.
      </p>
    </div>
  );
}
