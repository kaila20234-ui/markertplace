import { prisma } from "@/lib/prisma";
import ListingCard from "@/components/ListingCard";
import SaveSearchButton from "@/components/SaveSearchButton";
import { NIGERIAN_STATES } from "@/lib/nigerian-states";

export default async function SearchPage({
  searchParams
}: {
  searchParams: Promise<{ query?: string; category?: string; location?: string }>;
}) {
  const { query, category, location } = await searchParams;

  const [listings, categories] = await Promise.all([
    prisma.listing.findMany({
      where: {
        status: "ACTIVE",
        ...(query && {
          OR: [
            { title: { contains: query, mode: "insensitive" } },
            { description: { contains: query, mode: "insensitive" } }
          ]
        }),
        ...(category && { category: { slug: category } }),
        ...(location && { location: { contains: location, mode: "insensitive" } })
      },
      orderBy: [{ isBoosted: "desc" }, { createdAt: "desc" }],
      include: {
        images: { take: 1, orderBy: { position: "asc" } },
        seller: { select: { name: true, isVerified: true } }
      },
      take: 40
    }),
    prisma.category.findMany({ where: { parentId: null } })
  ]);

  const matchedCategory = categories.find((c) => c.slug === category);

  return (
    <div className="grid md:grid-cols-4 gap-8">
      <aside className="space-y-6">
        <div>
          <h2 className="label mb-2">Category</h2>
          <div className="space-y-1">
            <a
              href={`/search?${query ? `query=${query}&` : ""}`}
              className={`block text-sm py-1 ${!category ? "text-ink-900 font-medium" : "text-ink-500 hover:text-ink-800"}`}
            >
              All categories
            </a>
            {categories.map((c) => (
              <a
                key={c.id}
                href={`/search?${query ? `query=${query}&` : ""}category=${c.slug}`}
                className={`block text-sm py-1 ${category === c.slug ? "text-ink-900 font-medium" : "text-ink-500 hover:text-ink-800"}`}
              >
                {c.name}
              </a>
            ))}
          </div>
        </div>

        <div>
          <h2 className="label mb-2">Location</h2>
          <div className="space-y-1 max-h-64 overflow-y-auto pr-1">
            <a
              href={`/search?${query ? `query=${query}&` : ""}${category ? `category=${category}&` : ""}`}
              className={`block text-sm py-1 ${!location ? "text-ink-900 font-medium" : "text-ink-500 hover:text-ink-800"}`}
            >
              All Nigeria
            </a>
            {NIGERIAN_STATES.map((s) => (
              <a
                key={s}
                href={`/search?${query ? `query=${query}&` : ""}${category ? `category=${category}&` : ""}location=${encodeURIComponent(s)}`}
                className={`block text-sm py-1 ${location === s ? "text-ink-900 font-medium" : "text-ink-500 hover:text-ink-800"}`}
              >
                {s}
              </a>
            ))}
          </div>
        </div>
      </aside>

      <div className="md:col-span-3">
        <h1 className="font-display text-xl text-ink-900 mb-1">
          {query ? `Results for "${query}"` : "All listings"}
        </h1>
        <div className="flex items-center justify-between mb-5">
          <p className="text-sm text-ink-400">{listings.length} listing{listings.length !== 1 ? "s" : ""} found</p>
          {(query || category || location) && (
            <SaveSearchButton query={query} categoryId={matchedCategory?.id} location={location} />
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          {listings.map((listing) => (
            <ListingCard
              key={listing.id}
              slug={listing.slug}
              title={listing.title}
              priceKobo={listing.priceKobo}
              imageUrl={listing.images[0]?.url}
              sellerName={listing.seller.name}
              sellerVerified={listing.seller.isVerified}
              isBoosted={listing.isBoosted}
            />
          ))}
          {listings.length === 0 && (
            <p className="text-sm text-ink-400 col-span-full py-16 text-center">
              No listings match your search. Try a different keyword or category.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
