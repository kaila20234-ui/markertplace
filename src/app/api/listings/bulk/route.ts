import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { parseCsv } from "@/lib/csv";
import { requireApiRole } from "@/lib/account-access";

// Expected CSV columns: title,description,price,quantity,condition,location,category,imageUrls
// imageUrls is a single field with images separated by a pipe character, e.g. "url1|url2"
// Fields containing commas should be wrapped in quotes, e.g. "Nice, comfy sofa".

export async function POST(req: NextRequest) {
  const access = await requireApiRole("SELLER");
  if (!("userId" in access)) return access;
  const { userId } = access;

  const { csv } = await req.json();
  if (!csv || typeof csv !== "string") {
    return NextResponse.json({ error: "No CSV content provided." }, { status: 400 });
  }

  const rows = parseCsv(csv);
  const categories = await prisma.category.findMany();
  const categoryByName = new Map(categories.map((c) => [c.name.toLowerCase(), c.id]));

  const [activeListingCount, subscription, user] = await Promise.all([
    prisma.listing.count({ where: { sellerId: userId, status: "ACTIVE" } }),
    prisma.subscription.findFirst({ where: { userId, status: "ACTIVE" }, include: { plan: true }, orderBy: { startedAt: "desc" } }),
    prisma.user.findUnique({ where: { id: userId }, select: { bonusListingSlots: true } })
  ]);
  const maxListings = (subscription?.plan.maxListings ?? 5) + (user?.bonusListingSlots ?? 0);
  const remainingSlots = maxListings - activeListingCount;

  const results: { title: string; status: "created" | "skipped"; reason?: string }[] = [];
  let created = 0;

  for (const row of rows) {
    if (created >= remainingSlots) {
      results.push({ title: row.title || "(untitled)", status: "skipped", reason: "Plan listing limit reached" });
      continue;
    }
    const categoryId = categoryByName.get((row.category || "").toLowerCase());
    const priceKobo = Math.round(Number(row.price) * 100);
    const imageUrls = (row.imageUrls || "").split("|").map((s) => s.trim()).filter(Boolean);

    if (!row.title || !categoryId || !priceKobo || imageUrls.length === 0) {
      results.push({ title: row.title || "(untitled)", status: "skipped", reason: "Missing or invalid required field" });
      continue;
    }

    const slug = `${row.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now().toString(36)}-${created}`;

    await prisma.listing.create({
      data: {
        title: row.title,
        description: row.description || row.title,
        priceKobo,
        quantity: Number(row.quantity) || 1,
        condition: row.condition === "used" ? "used" : "new",
        location: row.location || "Not specified",
        categoryId,
        sellerId: userId,
        slug,
        isBoosted: subscription?.plan.boostedSearch ?? false,
        expiresAt: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
        images: { create: imageUrls.map((url, position) => ({ url, position })) }
      }
    });
    results.push({ title: row.title, status: "created" });
    created += 1;
  }

  return NextResponse.json({ createdCount: created, results });
}
