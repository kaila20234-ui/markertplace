import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { escapeHtml, sendEmail } from "@/lib/email";
import { requireApiRole } from "@/lib/account-access";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const listing = await prisma.listing.findUnique({
    where: { id },
    include: {
      images: { orderBy: { position: "asc" } },
      seller: {
        select: {
          id: true,
          name: true,
          isVerified: true,
          avatarUrl: true,
          location: true,
          createdAt: true
        }
      },
      category: true
    }
  });

  if (!listing) {
    return NextResponse.json({ error: "Listing not found." }, { status: 404 });
  }

  // Fire-and-forget view count increment — doesn't block the response.
  prisma.listing.update({ where: { id }, data: { viewCount: { increment: 1 } } }).catch(() => {});

  return NextResponse.json(listing);
}

// Only these fields are ever seller-editable. Everything else (isBoosted, viewCount,
// isPinned, status, collectionId, etc.) has its own dedicated, properly-gated endpoint —
// accepting an arbitrary request body here would let a seller set those directly.
const editSchema = z.object({
  title: z.string().min(5).optional(),
  description: z.string().min(20).optional(),
  priceKobo: z.number().int().positive().optional(),
  quantity: z.number().int().min(0).optional(),
  condition: z.enum(["new", "used"]).optional(),
  location: z.string().min(2).optional(),
  categoryId: z.string().optional(),
  imageUrls: z.array(z.string().url()).min(1).optional(),
  videoUrl: z.string().url().optional().nullable(),
  allowInstallments: z.boolean().optional(),
  depositPercent: z.number().int().min(10).max(90).optional().nullable()
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await requireApiRole("SELLER");
  if (!("userId" in access)) return access;

  const listing = await prisma.listing.findUnique({ where: { id } });
  if (!listing) return NextResponse.json({ error: "Listing not found." }, { status: 404 });
  if (listing.sellerId !== access.userId) {
    return NextResponse.json({ error: "You can only edit your own listings." }, { status: 403 });
  }

  const body = await req.json();
  const parsed = editSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  if (parsed.data.categoryId) {
    const category = await prisma.category.findUnique({ where: { id: parsed.data.categoryId } });
    if (!category) return NextResponse.json({ error: "Invalid category." }, { status: 400 });
  }

  const { imageUrls, ...fields } = parsed.data;

  const updated = await prisma.$transaction(async (tx) => {
    if (imageUrls) {
      await tx.listingImage.deleteMany({ where: { listingId: id } });
      await tx.listingImage.createMany({
        data: imageUrls.map((url, position) => ({ listingId: id, url, position }))
      });
    }
    return tx.listing.update({ where: { id }, data: fields, include: { images: true } });
  });

  // Wishlisting something is an implicit signal of interest at a price point — if that
  // price actually drops, that's exactly the moment those buyers want to hear about it.
  if (typeof fields.priceKobo === "number" && fields.priceKobo < listing.priceKobo) {
    const wishlisters = await prisma.wishlistItem.findMany({
      where: { listingId: id },
      include: { user: { select: { email: true } } }
    });
    const listingUrl = `${process.env.NEXTAUTH_URL}/listings/${updated.slug}`;
    for (const w of wishlisters) {
      sendEmail({
        to: w.user.email,
        subject: `Price drop: ${updated.title}`,
        html: `<p>An item on your wishlist just dropped in price — now ${(fields.priceKobo / 100).toLocaleString()} (was ${(listing.priceKobo / 100).toLocaleString()}). <a href="${escapeHtml(listingUrl)}">Take a look</a>.</p>`
      }).catch(() => {});
    }
  }

  return NextResponse.json(updated);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await requireApiRole("SELLER");
  if (!("userId" in access)) return access;

  const listing = await prisma.listing.findUnique({ where: { id } });
  if (!listing) return NextResponse.json({ error: "Listing not found." }, { status: 404 });
  if (listing.sellerId !== access.userId) {
    return NextResponse.json({ error: "You can only remove your own listings." }, { status: 403 });
  }

  await prisma.listing.update({ where: { id }, data: { status: "REMOVED" } });
  return NextResponse.json({ removed: true });
}
