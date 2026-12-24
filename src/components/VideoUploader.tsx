"use client";

import { useState } from "react";

export default function VideoUploader({ url, onChange }: { url: string | null; onChange: (url: string | null) => void }) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    setUploading(true);

    try {
      const sigRes = await fetch("/api/uploads/cloudinary-signature", { method: "POST" });
      if (!sigRes.ok) {
        const data = await sigRes.json();
        throw new Error(data.error || "Upload isn't available right now.");
      }
      const { timestamp, signature, folder, apiKey, cloudName } = await sigRes.json();

      const formData = new FormData();
      formData.append("file", file);
      formData.append("api_key", apiKey);
      formData.append("timestamp", String(timestamp));
      formData.append("signature", signature);
      formData.append("folder", folder);

      const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/video/upload`, {
        method: "POST",
        body: formData
      });
      if (!res.ok) throw new Error("Video upload failed.");
      const data = await res.json();
      onChange(data.secure_url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div>
      {url ? (
        <div className="flex items-center gap-2 mb-2">
          <video src={url} className="h-16 w-28 rounded-lg object-cover bg-ink-50" muted />
          <button type="button" onClick={() => onChange(null)} className="text-xs text-ink-400 hover:text-red-600">
            Remove video
          </button>
        </div>
      ) : (
        <label className="inline-flex items-center justify-center h-16 w-28 rounded-lg border border-dashed border-ink-300 text-xs text-ink-400 cursor-pointer hover:border-brass-400 hover:text-brass-600 mb-2">
          {uploading ? "Uploading…" : "+ Add video"}
          <input
            type="file"
            accept="video/*"
            className="hidden"
            disabled={uploading}
            onChange={(e) => handleFile(e.target.files?.[0])}
          />
        </label>
      )}
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
