"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import ImageUploader from "@/components/ImageUploader";
import VideoUploader from "@/components/VideoUploader";
import { useCurrency } from "@/lib/currency-context";
import { NIGERIAN_STATES } from "@/lib/nigerian-states";

type Category = { id: string; name: string };

type FormValues = {
  title: string;
  description: string;
  price: string;
  quantity: string;
  condition: string;
  location: string;
  categoryId: string;
  imageUrls: string[];
  videoUrl: string | null;
  allowInstallments: boolean;
  depositPercent: number | null;
};

export default function EditListingForm({
  listingId,
  categories,
  initialValues
}: {
  listingId: string;
  categories: Category[];
  initialValues: FormValues;
}) {
  const router = useRouter();
  const { currencyCode } = useCurrency();
  const [form, setForm] = useState(initialValues);
  const [imageUrls, setImageUrls] = useState(initialValues.imageUrls);
  const [videoUrl, setVideoUrl] = useState(initialValues.videoUrl);
  const [allowInstallments, setAllowInstallments] = useState(initialValues.allowInstallments);
  const [depositPercent, setDepositPercent] = useState(String(initialValues.depositPercent ?? 50));
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (imageUrls.length === 0) {
      setError("Keep at least one photo.");
      return;
    }

    setLoading(true);

    const res = await fetch(`/api/listings/${listingId}`, {
      method: "PATCH",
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
        allowInstallments,
        depositPercent: allowInstallments ? Number(depositPercent) : null
      })
    });

    setLoading(false);

    if (!res.ok) {
      const data = await res.json();
      setError(data.error?.formErrors?.[0] ?? data.error ?? "Something went wrong.");
      return;
    }

    router.push("/dashboard/seller/listings");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="label">Photos</label>
        <ImageUploader urls={imageUrls} onChange={setImageUrls} />
      </div>

      <div>
        <label className="label">Video (optional)</label>
        <VideoUploader url={videoUrl} onChange={setVideoUrl} />
      </div>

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
      </div>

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

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => router.push("/dashboard/seller/listings")}
          className="btn-ghost flex-1"
        >
          Cancel
        </button>
        <button type="submit" disabled={loading} className="btn-accent flex-1">
          {loading ? "Saving…" : "Save changes"}
        </button>
      </div>
    </form>
  );
}
