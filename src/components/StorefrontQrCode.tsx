"use client";

import { useEffect, useState } from "react";

export default function StorefrontQrCode() {
  const [data, setData] = useState<{ qrCodeDataUrl: string; storeUrl: string } | null>(null);

  useEffect(() => {
    fetch("/api/seller/storefront-qr")
      .then((res) => res.json())
      .then(setData);
  }, []);

  if (!data) return null;

  return (
    <div className="card p-5">
      <h2 className="font-display text-base text-ink-900 mb-1">Storefront QR code</h2>
      <p className="text-xs text-ink-500 mb-3">
        Print this at your physical shop or stall — customers scan it to land straight on
        your store.
      </p>
      <img src={data.qrCodeDataUrl} alt="Storefront QR code" className="w-40 h-40 mb-3" />
      <a href={data.qrCodeDataUrl} download="storefront-qr-code.png" className="btn-ghost btn-sm">
        Download QR code
      </a>
    </div>
  );
}
