"use client";

import { useState } from "react";
import Image from "next/image";

export default function ImageUploader({
  urls,
  onChange
}: {
  urls: string[];
  onChange: (urls: string[]) => void;
}) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setError(null);
    setUploading(true);

    try {
      const sigRes = await fetch("/api/uploads/cloudinary-signature", { method: "POST" });
      if (!sigRes.ok) {
        const data = await sigRes.json();
        throw new Error(data.error || "Upload isn't available right now.");
      }
      const { timestamp, signature, folder, apiKey, cloudName } = await sigRes.json();

      const uploaded: string[] = [];
      for (const file of Array.from(files)) {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("api_key", apiKey);
        formData.append("timestamp", String(timestamp));
        formData.append("signature", signature);
        formData.append("folder", folder);

        const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
          method: "POST",
          body: formData
        });
        if (!res.ok) throw new Error("One of the images failed to upload.");
        const data = await res.json();
        uploaded.push(data.secure_url);
      }

      onChange([...urls, ...uploaded]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  function removeAt(index: number) {
    onChange(urls.filter((_, i) => i !== index));
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2 mb-2">
        {urls.map((url, i) => (
          <div key={url} className="h-16 w-16 rounded-lg overflow-hidden relative bg-ink-50 border border-ink-100">
            <Image src={url} alt="" fill className="object-cover" />
            <button
              type="button"
              onClick={() => removeAt(i)}
              className="absolute top-0.5 right-0.5 h-4 w-4 rounded-full bg-ink-900/70 text-white text-[10px] flex items-center justify-center"
              aria-label="Remove image"
            >
              ×
            </button>
          </div>
        ))}
        <label className="h-16 w-16 rounded-lg border border-dashed border-ink-300 flex items-center justify-center text-xs text-ink-400 cursor-pointer hover:border-brass-400 hover:text-brass-600">
          {uploading ? "…" : "+ Add"}
          <input
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            disabled={uploading}
            onChange={(e) => handleFiles(e.target.files)}
          />
        </label>
      </div>
      {error && <p className="text-xs text-red-600">{error}</p>}
      <p className="text-xs text-ink-400">First photo becomes the cover image.</p>
    </div>
  );
}
