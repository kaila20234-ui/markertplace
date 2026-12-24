"use client";

import Link from "next/link";
import Image from "next/image";
import { useCurrency } from "@/lib/currency-context";

type ListingCardProps = {
  slug: string;
  title: string;
  priceKobo: number;
  imageUrl?: string;
  sellerName: string;
  sellerVerified: boolean;
  isBoosted?: boolean;
};

export default function ListingCard({
  slug,
  title,
  priceKobo,
  imageUrl,
  sellerName,
  sellerVerified,
  isBoosted
}: ListingCardProps) {
  const { format } = useCurrency();

  return (
    <Link
      href={`/listings/${slug}`}
      className="group block card overflow-hidden hover:shadow-md hover:-translate-y-0.5 transition-all duration-200"
    >
      <div className="aspect-square bg-ink-50 relative overflow-hidden">
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt={title}
            fill
            className="object-cover group-hover:scale-[1.03] transition-transform duration-300"
          />
        ) : (
          <div className="h-full flex items-center justify-center text-ink-300 text-xs">No image</div>
        )}
        {isBoosted && (
          <span className="absolute top-2 left-2 badge-brass bg-surface/90">Featured</span>
        )}
      </div>
      <div className="p-3">
        <p className="text-sm text-ink-800 truncate">{title}</p>
        <p className="font-display text-base text-ink-900 mt-1">{format(priceKobo)}</p>
        <p className="text-xs text-ink-400 mt-1.5 flex items-center gap-1 truncate">
          {sellerName}
          {sellerVerified && <span className="text-ink-600">· ✓ Verified</span>}
        </p>
      </div>
    </Link>
  );
}
