"use client";

import { useState } from "react";
import Link from "next/link";

type Result = { title: string; status: "created" | "skipped"; reason?: string };

export default function BulkUploadPage() {
  const [csv, setCsv] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<Result[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setCsv(text);
  }

  async function handleSubmit() {
    setError(null);
    setLoading(true);
    const res = await fetch("/api/listings/bulk", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ csv })
    });
    setLoading(false);
    if (!res.ok) {
      setError("Upload failed. Check your CSV format and try again.");
      return;
    }
    const data = await res.json();
    setResults(data.results);
  }

  return (
    <div className="max-w-xl">
      <h1 className="font-display text-xl text-ink-900 mb-1">Bulk upload listings</h1>
      <p className="text-sm text-ink-500 mb-6">
        For sellers with large catalogs. Upload a CSV instead of creating listings one by one.
      </p>

      <div className="card p-5 mb-5">
        <p className="text-xs text-ink-500 mb-2">Required columns, in this order:</p>
        <code className="text-xs bg-ink-50 rounded-lg p-2.5 block overflow-x-auto text-ink-700">
          title,description,price,quantity,condition,location,category,imageUrls
        </code>
        <p className="text-xs text-ink-400 mt-2">
          <code>price</code> is in naira (e.g. 15000). <code>condition</code> is "new" or "used".{" "}
          <code>category</code> must match an existing category name exactly.{" "}
          <code>imageUrls</code> can hold multiple links separated by a pipe (<code>|</code>). If a
          field contains a comma (e.g. a description), wrap it in double quotes.
        </p>
      </div>

      <input type="file" accept=".csv,text/csv" onChange={handleFile} className="input mb-3" />

      {csv && (
        <textarea
          value={csv}
          onChange={(e) => setCsv(e.target.value)}
          rows={8}
          className="input font-mono text-xs mb-3"
        />
      )}

      {error && <p className="text-sm text-red-600 mb-3">{error}</p>}

      <button onClick={handleSubmit} disabled={!csv || loading} className="btn-accent w-full mb-6">
        {loading ? "Uploading…" : "Upload listings"}
      </button>

      {results && (
        <div className="space-y-1.5">
          {results.map((r, i) => (
            <div key={i} className="flex items-center justify-between text-sm py-1 border-b border-ink-50">
              <span className="text-ink-700 truncate">{r.title}</span>
              <span className={r.status === "created" ? "text-ink-600" : "text-red-600"}>
                {r.status === "created" ? "Created" : r.reason}
              </span>
            </div>
          ))}
          <Link href="/dashboard/seller/listings" className="btn-ghost btn-sm mt-4 w-full text-center block">
            View your listings
          </Link>
        </div>
      )}
    </div>
  );
}
