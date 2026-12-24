import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { notify } from "@/lib/email";
import { scanForProhibitedContent } from "@/lib/content-moderation";
import { requireApiRole } from "@/lib/account-access";

const LISTING_LIFETIME_DAYS = 60;

// GET /api/listings?query=iphone&category=phones-tablets&location=Abuja
// Public — no login required, so search engines and anonymous visitors can browse.
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const query = searchParams.get("query") ?? undefined;
  const categorySlug = searchParams.get("category") ?? undefined;
  const location = searchParams.get("location") ?? undefined;
  const page = Number(searchParams.get("page") ?? "1");
  const pageSize = 20;

  const listings = await prisma.listing.findMany({
    where: {
      status: "ACTIVE",
      ...(query && {
        OR: [
          { title: { contains: query, mode: "insensitive" } },
          { description: { contains: query, mode: "insensitive" } }
        ]
      }),
      ...(categorySlug && { category: { slug: categorySlug } }),
      ...(location && { location: { contains: location, mode: "insensitive" } })
    },
    include: {
      images: { orderBy: { position: "asc" }, take: 1 },
      seller: { select: { id: true, name: true, isVerified: true } }
    },
    // Boosted (Pro/Premium) listings surface first, then newest.
    orderBy: [{ isBoosted: "desc" }, { createdAt: "desc" }],
    skip: (page - 1) * pageSize,
    take: pageSize
  });

  return NextResponse.json({ listings, page, pageSize });
}

const createListingSchema = z.object({
  title: z.string().min(5),
  description: z.string().min(20),
  priceKobo: z.number().int().positive(),
  quantity: z.number().int().positive().default(1),
  condition: z.enum(["new", "used"]).default("new"),
  location: z.string().min(2),
  categoryId: z.string(),
  imageUrls: z.array(z.string().url()).min(1, "Add at least one photo"),
  videoUrl: z.string().url().optional().nullable(),
  allowInstallments: z.boolean().optional(),
  depositPercent: z.number().int().min(10).max(90).optional(),
  isAuction: z.boolean().optional(),
  auctionEndsAt: z.string().datetime().optional(),
  startingBidKobo: z.number().int().positive().optional(),
  minBidIncrementKobo: z.number().int().positive().optional()
});

// POST /api/listings — requires login, and enforces the seller's plan listing limit.
export async function POST(req: NextRequest) {
  const access = await requireApiRole("SELLER");
  if (!("userId" in access)) return access;
  const { userId } = access;

  const body = await req.json();
  const parsed = createListingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const [activeListingCount, subscription, user] = await Promise.all([
    prisma.listing.count({ where: { sellerId: userId, status: "ACTIVE" } }),
    prisma.subscription.findFirst({
      where: { userId, status: "ACTIVE" },
      include: { plan: true },
      orderBy: { startedAt: "desc" }
    }),
    prisma.user.findUnique({ where: { id: userId }, select: { bonusListingSlots: true } })
  ]);

  const maxListings = (subscription?.plan.maxListings ?? 5) + (user?.bonusListingSlots ?? 0);
  if (activeListingCount >= maxListings) {
    return NextResponse.json(
      { error: `Your plan allows up to ${maxListings} active listings. Upgrade to add more.` },
      { status: 403 }
    );
  }

  const { imageUrls, ...data } = parsed.data;
  const slug = `${data.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now().toString(36)}`;

  if (data.isAuction) {
    if (!data.auctionEndsAt) {
      return NextResponse.json({ error: "Set an end time for the auction." }, { status: 400 });
    }
    if (new Date(data.auctionEndsAt) <= new Date()) {
      return NextResponse.json({ error: "Auction end time must be in the future." }, { status: 400 });
    }
    data.startingBidKobo = data.startingBidKobo ?? data.priceKobo;
  }

  const listing = await prisma.listing.create({
    data: {
      ...data,
      slug,
      sellerId: userId,
      isBoosted: subscription?.plan.boostedSearch ?? false,
      expiresAt: new Date(Date.now() + LISTING_LIFETIME_DAYS * 24 * 60 * 60 * 1000),
      images: {
        create: imageUrls.map((url, position) => ({ url, position }))
      }
    },
    include: { images: true, seller: { select: { name: true } } }
  });

  // Catch obvious prohibited-content patterns automatically and route straight into
  // the same admin review queue as a user-filed report — this doesn't block the
  // listing from going live (a false positive shouldn't cost a legitimate seller a
  // sale), it just makes sure a human looks at it quickly.
  const matchedTerms = scanForProhibitedContent(`${listing.title} ${listing.description}`);
  if (matchedTerms.length > 0) {
    await prisma.report.create({
      data: {
        isAutomated: true,
        targetListingId: listing.id,
        reason: "Automated content scan",
        details: `Matched terms: ${matchedTerms.join(", ")}`
      }
    });
  }

  // Notify anyone following this store — capped so one seller can't trigger a huge
  // send burst from a single request; a background job would be the scalable version.
  const followers = await prisma.storeFollow.findMany({
    where: { sellerId: userId },
    include: { follower: { select: { email: true } } },
    take: 200
  });
  const listingUrl = `${process.env.NEXTAUTH_URL}/listings/${listing.slug}`;
  for (const follow of followers) {
    notify.newListingFromFollowedStore(follow.follower.email, listing.seller.name, listing.title, listingUrl).catch(() => {});
  }

  return NextResponse.json(listing, { status: 201 });
}
