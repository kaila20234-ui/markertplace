"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import ImageUploader from "@/components/ImageUploader";

export default function VerificationForm() {
  const router = useRouter();
  const [docType, setDocType] = useState("national_id");
  const [fileUrls, setFileUrls] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (fileUrls.length === 0) {
      setError("Upload a photo of your document first.");
      return;
    }
    setLoading(true);
    const res = await fetch("/api/seller/verification", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ docType, fileUrl: fileUrls[0] })
    });
    setLoading(false);
    if (!res.ok) {
      setError("Couldn't submit — try again.");
      return;
    }
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="label">Document type</label>
        <select className="input" value={docType} onChange={(e) => setDocType(e.target.value)}>
          <option value="national_id">National ID</option>
          <option value="cac_certificate">Business registration (CAC)</option>
        </select>
      </div>
      <div>
        <label className="label">Document photo</label>
        <ImageUploader urls={fileUrls} onChange={(urls) => setFileUrls(urls.slice(-1))} />
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button type="submit" disabled={loading} className="btn-primary w-full">
        {loading ? "Submitting…" : "Submit for review"}
      </button>
    </form>
  );
}
