"use client";

import { useState } from "react";
import Image from "next/image";

export default function ListingMediaGallery({
  images,
  videoUrl,
  title
}: {
  images: { id: string; url: string }[];
  videoUrl: string | null;
  title: string;
}) {
  const [showVideo, setShowVideo] = useState(Boolean(videoUrl));

  return (
    <div>
      <div className="aspect-square bg-ink-50 rounded-2xl relative overflow-hidden">
        {showVideo && videoUrl ? (
          <video src={videoUrl} className="w-full h-full object-cover" controls autoPlay muted loop playsInline />
        ) : images[0] ? (
          <Image src={images[0].url} alt={title} fill className="object-cover" />
        ) : (
          <div className="h-full flex items-center justify-center text-ink-300 text-sm">No image</div>
        )}
      </div>

      <div className="flex gap-2 mt-2">
        {videoUrl && (
          <button
            onClick={() => setShowVideo(true)}
            className={`h-16 w-16 rounded-lg relative overflow-hidden flex items-center justify-center text-xs shrink-0 ${
              showVideo ? "ring-2 ring-brass-400" : "bg-ink-900 text-canvas"
            }`}
          >
            {!showVideo && "▶ Video"}
            {showVideo && <video src={videoUrl} className="w-full h-full object-cover" muted />}
          </button>
        )}
        {images.map((img) => (
          <button
            key={img.id}
            onClick={() => setShowVideo(false)}
            className="h-16 w-16 bg-ink-50 rounded-lg relative overflow-hidden shrink-0"
          >
            <Image src={img.url} alt="" fill className="object-cover" />
          </button>
        ))}
      </div>
    </div>
  );
}
