"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { useCart } from "@/lib/cart-context";
import { useCurrency } from "@/lib/currency-context";
import { NIGERIAN_STATES } from "@/lib/nigerian-states";

type PickupPoint = { id: string; name: string; address: string; state: string };

export default function CartPage() {
  const router = useRouter();
  const { items, removeItem, updateQuantity, totalKobo, clear } = useCart();
  const { format } = useCurrency();
  const [address, setAddress] = useState("");
  const [promoCode, setPromoCode] = useState("");
  const [giftCardCode, setGiftCardCode] = useState("");
  const [deliveryMethod, setDeliveryMethod] = useState<"HOME" | "PICKUP">("HOME");
  const [pickupState, setPickupState] = useState("");
  const [pickupPoints, setPickupPoints] = useState<PickupPoint[]>([]);
  const [pickupPointId, setPickupPointId] = useState("");
  const [paymentPlan, setPaymentPlan] = useState<"FULL" | "DEPOSIT_BALANCE">("FULL");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Installment payment is only offered when the cart is exactly one eligible item —
  // splitting a deposit/balance across multiple sellers isn't supported.
  const installmentEligible =
    items.length === 1 && items[0].allowInstallments && items[0].depositPercent && !items[0].offerId;

  useEffect(() => {
    if (deliveryMethod !== "PICKUP" || !pickupState) return;
    fetch(`/api/pickup-points?state=${encodeURIComponent(pickupState)}`)
      .then((res) => res.json())
      .then(setPickupPoints);
  }, [deliveryMethod, pickupState]);

  async function handleCheckout() {
    setError(null);
    if (deliveryMethod === "HOME" && !address.trim()) {
      setError("Enter a delivery address before checking out.");
      return;
    }
    if (deliveryMethod === "PICKUP" && !pickupPointId) {
      setError("Choose a pickup point before checking out.");
      return;
    }
    setLoading(true);

    const res = await fetch("/api/orders/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        deliveryAddress: deliveryMethod === "HOME" ? address : "Pickup at hub",
        deliveryMethod,
        ...(deliveryMethod === "PICKUP" && { pickupPointId }),
        items: items.map((i) => ({ listingId: i.listingId, quantity: i.quantity, offerId: i.offerId })),
        ...(promoCode.trim() && { promoCode: promoCode.trim() }),
        ...(giftCardCode.trim() && { giftCardCode: giftCardCode.trim() }),
        paymentPlan: installmentEligible ? paymentPlan : "FULL"
      })
    });

    setLoading(false);

    if (res.status === 401) {
      router.push("/sign-in");
      return;
    }
    if (!res.ok) {
      const data = await res.json();
      setError(data.error ?? "Checkout failed. Please try again.");
      return;
    }

    const data = await res.json();
    clear();
    window.location.href = data.authorizationUrl; // redirect to Paystack
  }

  if (items.length === 0) {
    return (
      <div className="text-center py-20">
        <h1 className="font-display text-xl text-ink-900 mb-2">Your cart is empty</h1>
        <p className="text-sm text-ink-500 mb-6">Browse listings and add something you like.</p>
        <Link href="/" className="btn-primary">Start browsing</Link>
      </div>
    );
  }

  const depositAmount =
    installmentEligible && items[0].depositPercent ? Math.round(totalKobo * (items[0].depositPercent / 100)) : 0;

  return (
    <div className="grid md:grid-cols-3 gap-8">
      <div className="md:col-span-2 space-y-3">
        <h1 className="font-display text-xl text-ink-900 mb-2">Your cart</h1>
        {items.map((item) => (
          <div key={item.listingId} className="card p-3 flex items-center gap-3">
            <div className="h-16 w-16 bg-ink-50 rounded-lg relative overflow-hidden shrink-0">
              {item.imageUrl && <Image src={item.imageUrl} alt={item.title} fill className="object-cover" />}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm text-ink-800 truncate">{item.title}</p>
              <p className="text-sm text-ink-900 font-medium mt-0.5">{format(item.priceKobo)}</p>
              {item.offerId && <p className="text-xs text-brass-600">Negotiated price</p>}
            </div>
            <input
              type="number"
              min={1}
              disabled={Boolean(item.offerId)}
              value={item.quantity}
              onChange={(e) => updateQuantity(item.listingId, Number(e.target.value))}
              className="input w-16 text-center"
            />
            <button onClick={() => removeItem(item.listingId)} className="text-xs text-ink-400 hover:text-red-600">
              Remove
            </button>
          </div>
        ))}
      </div>

      <div className="card p-5 h-fit">
        <h2 className="font-display text-lg text-ink-900 mb-4">Order summary</h2>
        <div className="flex justify-between text-sm text-ink-600 mb-2">
          <span>Subtotal</span>
          <span>{format(totalKobo)}</span>
        </div>

        <label className="label">Promo code (optional)</label>
        <input
          className="input mb-3"
          value={promoCode}
          onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
          placeholder="e.g. WELCOME10"
        />

        <label className="label">Gift card code (optional)</label>
        <input
          className="input mb-3"
          value={giftCardCode}
          onChange={(e) => setGiftCardCode(e.target.value.toUpperCase())}
          placeholder="e.g. GC-A1B2C3D4E5"
        />

        <label className="label">Delivery method</label>
        <div className="flex gap-3 mb-3">
          <label className="flex items-center gap-1.5 text-sm">
            <input type="radio" checked={deliveryMethod === "HOME"} onChange={() => setDeliveryMethod("HOME")} />
            Home delivery
          </label>
          <label className="flex items-center gap-1.5 text-sm">
            <input type="radio" checked={deliveryMethod === "PICKUP"} onChange={() => setDeliveryMethod("PICKUP")} />
            Pickup point
          </label>
        </div>

        {deliveryMethod === "HOME" ? (
          <>
            <label className="label">Delivery address</label>
            <textarea
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              rows={3}
              className="input mb-3"
              placeholder="Street, city, state"
            />
          </>
        ) : (
          <>
            <label className="label">State</label>
            <select className="input mb-2" value={pickupState} onChange={(e) => { setPickupState(e.target.value); setPickupPointId(""); }}>
              <option value="">Select a state</option>
              {NIGERIAN_STATES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            {pickupState && (
              <select className="input mb-3" value={pickupPointId} onChange={(e) => setPickupPointId(e.target.value)}>
                <option value="">Select a pickup point</option>
                {pickupPoints.map((p) => (
                  <option key={p.id} value={p.id}>{p.name} — {p.address}</option>
                ))}
                {pickupPoints.length === 0 && <option disabled>No pickup points in this state yet</option>}
              </select>
            )}
          </>
        )}

        {installmentEligible && (
          <div className="mb-3">
            <label className="label">Payment</label>
            <label className="flex items-center gap-1.5 text-sm mb-1.5">
              <input type="radio" checked={paymentPlan === "FULL"} onChange={() => setPaymentPlan("FULL")} />
              Pay in full — {format(totalKobo)}
            </label>
            <label className="flex items-center gap-1.5 text-sm">
              <input type="radio" checked={paymentPlan === "DEPOSIT_BALANCE"} onChange={() => setPaymentPlan("DEPOSIT_BALANCE")} />
              Pay deposit now ({format(depositAmount)}), rest when seller ships
            </label>
          </div>
        )}

        {error && <p className="text-sm text-red-600 mb-3">{error}</p>}

        <button onClick={handleCheckout} disabled={loading} className="btn-accent w-full">
          {loading
            ? "Redirecting to payment…"
            : paymentPlan === "DEPOSIT_BALANCE" && installmentEligible
              ? `Pay deposit — ${format(depositAmount)}`
              : `Pay ${format(totalKobo)} via escrow`}
        </button>
      </div>
    </div>
  );
}
