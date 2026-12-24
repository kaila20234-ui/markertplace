"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import ImageUploader from "@/components/ImageUploader";
import VideoUploader from "@/components/VideoUploader";
import { useCurrency } from "@/lib/currency-context";
import { NIGERIAN_STATES } from "@/lib/nigerian-states";

type Category = { id: string; name: string };

export default function NewListingPage() {
  const router = useRouter();
  const { currencyCode, format } = useCurrency();
  const [categories, setCategories] = useState<Category[]>([]);
  const [priceSuggestion, setPriceSuggestion] = useState<{ medianKobo: number; lowKobo: number; highKobo: number } | null>(null);
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [allowInstallments, setAllowInstallments] = useState(false);
  const [depositPercent, setDepositPercent] = useState("50");
  const [isAuction, setIsAuction] = useState(false);
  const [auctionEndsAt, setAuctionEndsAt] = useState("");
  const [startingBid, setStartingBid] = useState("");
  const [form, setForm] = useState({
    title: "",
    description: "",
    price: "",
    quantity: "1",
    condition: "new",
    location: "",
    categoryId: ""
  });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/api/categories")
      .then((res) => res.json())
      .then((data) => setCategories(data));
  }, []);

  useEffect(() => {
    if (!form.categoryId || form.title.trim().length < 3) {
      setPriceSuggestion(null);
      return;
    }
    const timeout = setTimeout(() => {
      fetch(`/api/listings/price-suggestion?categoryId=${form.categoryId}&title=${encodeURIComponent(form.title)}`)
        .then((res) => res.json())
        .then((data) => setPriceSuggestion(data.available ? data : null));
    }, 500);
    return () => clearTimeout(timeout);
  }, [form.categoryId, form.title]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (imageUrls.length === 0) {
      setError("Add at least one photo.");
      return;
    }
    if (isAuction && !auctionEndsAt) {
      setError("Set an auction end time.");
      return;
    }

    setLoading(true);

    const res = await fetch("/api/listings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: form.title,
        description: form.description,
        priceKobo: Math.round(Number(form.price) * 100),
        quantity: Number(form.quantity),
        condition: form.condition,
        location: form.location,
        categoryId: form.categoryId,
        imageUrls,
        videoUrl,
        allowInstallments: isAuction ? false : allowInstallments,
        ...(!isAuction && allowInstallments && { depositPercent: Number(depositPercent) }),
        isAuction,
        ...(isAuction && {
          auctionEndsAt: new Date(auctionEndsAt).toISOString(),
          ...(startingBid && { startingBidKobo: Math.round(Number(startingBid) * 100) })
        })
      })
    });

    setLoading(false);

    if (res.status === 401) {
      router.push("/sign-in");
      return;
    }
    if (!res.ok) {
      const data = await res.json();
      setError(data.error?.formErrors?.[0] ?? data.error ?? "Something went wrong.");
      return;
    }

    router.push("/dashboard/seller/listings");
  }

  return (
    <div className="max-w-lg">
      <h1 className="font-display text-xl text-ink-900 mb-1">List a product</h1>
      <p className="text-sm text-ink-500 mb-6">Add clear photos and an honest description — it builds buyer trust.</p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="label">Photos</label>
          <ImageUploader urls={imageUrls} onChange={setImageUrls} />
        </div>

        <div>
          <label className="label">Video (optional)</label>
          <VideoUploader url={videoUrl} onChange={setVideoUrl} />
          <p className="text-xs text-ink-400 mt-1">
            A short video of the item builds far more buyer trust than photos alone.
          </p>
        </div>

        <div className="card p-3.5 bg-ink-50">
          <label className="flex items-center gap-2 text-sm text-ink-700 mb-2">
            <input type="checkbox" checked={isAuction} onChange={(e) => setIsAuction(e.target.checked)} />
            List as an auction instead of a fixed price
          </label>
          {isAuction && (
            <div className="grid grid-cols-2 gap-2 mt-2">
              <div>
                <label className="text-xs text-ink-500">Starting bid ({currencyCode}, optional)</label>
                <input type="number" className="input" value={startingBid} onChange={(e) => setStartingBid(e.target.value)} placeholder="Defaults to price above" />
              </div>
              <div>
                <label className="text-xs text-ink-500">Auction ends</label>
                <input type="datetime-local" className="input" value={auctionEndsAt} onChange={(e) => setAuctionEndsAt(e.target.value)} />
              </div>
            </div>
          )}
        </div>

        {!isAuction && (
        <div className="card p-3.5 bg-ink-50">
          <label className="flex items-center gap-2 text-sm text-ink-700 mb-2">
            <input type="checkbox" checked={allowInstallments} onChange={(e) => setAllowInstallments(e.target.checked)} />
            Allow buyers to pay in two parts (deposit now, balance later)
          </label>
          {allowInstallments && (
            <div className="flex items-center gap-2">
              <label className="text-xs text-ink-500">Deposit percentage:</label>
              <input
                type="number"
                min={10}
                max={90}
                className="input w-20"
                value={depositPercent}
                onChange={(e) => setDepositPercent(e.target.value)}
              />
              <span className="text-xs text-ink-500">%</span>
            </div>
          )}
          <p className="text-xs text-ink-400 mt-2">
            Good for custom or made-to-order items — you request the balance once you're
            ready to fulfill.
          </p>
        </div>
        )}

        <div>
          <label className="label">Title</label>
          <input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
        </div>

        <div>
          <label className="label">Category</label>
          <select
            className="input"
            value={form.categoryId}
            onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
            required
          >
            <option value="">Select a category</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="label">Description</label>
          <textarea
            className="input"
            rows={4}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            required
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Price ({currencyCode})</label>
            <input
              type="number"
              className="input"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
              required
            />
            {priceSuggestion && (
              <button
                type="button"
                onClick={() => setForm({ ...form, price: String(priceSuggestion.medianKobo / 100) })}
                className="text-xs text-brass-600 mt-1 text-left hover:underline"
              >
                Similar listings sell for around {format(priceSuggestion.medianKobo)} (typically{" "}
                {format(priceSuggestion.lowKobo)}–{format(priceSuggestion.highKobo)}) · Use this
              </button>
            )}
          </div>
          <div>
            <label className="label">Quantity</label>
            <input
              type="number"
              className="input"
              value={form.quantity}
              onChange={(e) => setForm({ ...form, quantity: e.target.value })}
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Condition</label>
            <select className="input" value={form.condition} onChange={(e) => setForm({ ...form, condition: e.target.value })}>
              <option value="new">New</option>
              <option value="used">Used</option>
            </select>
          </div>
          <div>
            <label className="label">Location</label>
            <select
              className="input"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              required
            >
              <option value="">Select a state</option>
              {NIGERIAN_STATES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <button type="submit" disabled={loading} className="btn-accent w-full">
          {loading ? "Publishing…" : "Publish listing"}
        </button>
      </form>
    </div>
  );
}
