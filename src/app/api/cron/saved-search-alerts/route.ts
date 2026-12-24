import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { notify } from "@/lib/email";

export async function POST(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  if (!process.env.CRON_SECRET || authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const searches = await prisma.savedSearch.findMany({ include: { user: { select: { email: true } } } });
  let notifiedCount = 0;

  for (const search of searches) {
    const matches = await prisma.listing.count({
      where: {
        status: "ACTIVE",
        createdAt: { gt: search.lastNotifiedAt },
        ...(search.query && {
          OR: [
            { title: { contains: search.query, mode: "insensitive" } },
            { description: { contains: search.query, mode: "insensitive" } }
          ]
        }),
        ...(search.categoryId && { categoryId: search.categoryId }),
        ...(search.location && { location: { contains: search.location, mode: "insensitive" } }),
        ...(search.maxPriceKobo && { priceKobo: { lte: search.maxPriceKobo } })
      }
    });

    if (matches > 0) {
      const label = search.query || search.location || "your search";
      const searchUrl = `${process.env.NEXTAUTH_URL}/search?${search.query ? `query=${encodeURIComponent(search.query)}` : ""}`;
      notify.savedSearchAlert(search.user.email, label, matches, searchUrl).catch(() => {});
      notifiedCount++;
    }

    await prisma.savedSearch.update({ where: { id: search.id }, data: { lastNotifiedAt: new Date() } });
  }

  return NextResponse.json({ checked: searches.length, notified: notifiedCount });
}

export async function GET(req: NextRequest) {
  return POST(req);
}
