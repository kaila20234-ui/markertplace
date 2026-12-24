"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import ImageUploader from "@/components/ImageUploader";
import { KNOWN_COURIERS } from "@/lib/courier";

export default function ShipOrderButton({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [expanded, setExpanded] = useState(false);
  const [photoUrls, setPhotoUrls] = useState<string[]>([]);
  const [courierName, setCourierName] = useState("");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleShip() {
    setLoading(true);
    await fetch(`/api/seller/orders/${orderId}/ship`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        photoUrl: photoUrls[0],
        courierName: courierName || undefined,
        trackingNumber: trackingNumber || undefined
      })
    });
    setLoading(false);
    router.refresh();
  }

  if (!expanded) {
    return (
      <button onClick={() => setExpanded(true)} className="btn-ghost btn-sm">
        Mark as shipped
      </button>
    );
  }

  return (
    <div className="card p-3 bg-ink-50">
      <p className="text-xs text-ink-500 mb-2">
        Optional: add a photo of the packaged item and tracking details.
      </p>
      <ImageUploader urls={photoUrls} onChange={setPhotoUrls} />
      <div className="grid grid-cols-2 gap-2 mt-2">
        <select className="input" value={courierName} onChange={(e) => setCourierName(e.target.value)}>
          <option value="">Courier (optional)</option>
          {KNOWN_COURIERS.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
          <option value="Other">Other</option>
        </select>
        <input
          className="input"
          placeholder="Tracking number"
          value={trackingNumber}
          onChange={(e) => setTrackingNumber(e.target.value)}
        />
      </div>
      <div className="flex gap-2 mt-2">
        <button onClick={() => setExpanded(false)} className="btn-ghost btn-sm">
          Cancel
        </button>
        <button onClick={handleShip} disabled={loading} className="btn-primary btn-sm">
          {loading ? "Updating…" : "Confirm shipped"}
        </button>
      </div>
    </div>
  );
}
