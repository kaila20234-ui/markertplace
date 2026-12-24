import { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXTAUTH_URL || "http://localhost:3000";

  const [listings, categories] = await Promise.all([
    prisma.listing.findMany({ where: { status: "ACTIVE" }, select: { slug: true, updatedAt: true }, take: 5000 }),
    prisma.category.findMany({ select: { slug: true } })
  ]);

  const staticRoutes = ["", "/search", "/pricing", "/terms", "/privacy", "/returns", "/about", "/contact"].map(
    (path) => ({ url: `${baseUrl}${path}`, lastModified: new Date() })
  );

  const listingRoutes = listings.map((l) => ({
    url: `${baseUrl}/listings/${l.slug}`,
    lastModified: l.updatedAt
  }));

  const categoryRoutes = categories.map((c) => ({
    url: `${baseUrl}/search?category=${c.slug}`,
    lastModified: new Date()
  }));

  return [...staticRoutes, ...listingRoutes, ...categoryRoutes];
}
