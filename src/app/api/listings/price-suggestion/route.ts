import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { median, percentile } from "@/lib/stats";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const categoryId = searchParams.get("categoryId");
  const title = searchParams.get("title") ?? "";

  if (!categoryId) return NextResponse.json({ error: "categoryId is required." }, { status: 400 });

  const sameCategory = await prisma.listing.findMany({
    where: { categoryId, status: "ACTIVE" },
    select: { title: true, priceKobo: true },
    take: 300
  });

  if (sameCategory.length < 3) {
    return NextResponse.json({ available: false, reason: "Not enough similar listings yet to suggest a price." });
  }

  // Prefer listings whose titles share at least one meaningful word with the seller's
  // draft title (e.g. "iPhone 13" matches other "iPhone" listings) — falls back to the
  // whole category if nothing matches closely enough.
  const titleWords = title
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length > 3);

  const titleMatches = titleWords.length
    ? sameCategory.filter((l) => titleWords.some((w) => l.title.toLowerCase().includes(w)))
    : [];

  const pool = titleMatches.length >= 3 ? titleMatches : sameCategory;
  const prices = pool.map((l) => l.priceKobo).sort((a, b) => a - b);

  return NextResponse.json({
    available: true,
    basedOnCount: pool.length,
    medianKobo: median(prices),
    lowKobo: percentile(prices, 0.25),
    highKobo: percentile(prices, 0.75),
    usedTitleMatch: titleMatches.length >= 3
  });
}
