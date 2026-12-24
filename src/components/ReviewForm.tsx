"use client";

import { useState } from "react";

export default function ReviewForm({ orderId }: { orderId: string }) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit() {
    setLoading(true);
    const res = await fetch("/api/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId, rating, comment })
    });
    setLoading(false);
    if (res.ok) setSubmitted(true);
  }

  if (submitted) {
    return <p className="text-sm text-ink-600">Thanks for your review.</p>;
  }

  return (
    <div className="card p-4">
      <p className="text-sm text-ink-700 mb-2">Rate your experience with this seller</p>
      <div className="flex gap-1 mb-3">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            onClick={() => setRating(n)}
            className={`text-xl ${n <= rating ? "text-brass-400" : "text-ink-200"}`}
            aria-label={`${n} star`}
          >
            ★
          </button>
        ))}
      </div>
      <textarea
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        rows={2}
        placeholder="Optional comment"
        className="input mb-3"
      />
      <button onClick={handleSubmit} disabled={loading} className="btn-primary btn-sm">
        {loading ? "Submitting…" : "Submit review"}
      </button>
    </div>
  );
}
