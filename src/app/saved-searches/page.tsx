import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import SavedSearchList from "@/components/SavedSearchList";
import { requirePageRole } from "@/lib/account-access";
import BuyerProfileShell from "@/components/BuyerProfileShell";

export default async function SavedSearchesPage() {
  await requirePageRole("BUYER");
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/sign-in");
  const userId = (session.user as any).id as string;

  const searches = await prisma.savedSearch.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" }
  });

  return (
    <BuyerProfileShell activeHref="/saved-searches">
      <div className="max-w-lg mx-auto">
        <h1 className="font-display text-xl text-ink-900 mb-1">Saved searches</h1>
        <p className="text-sm text-ink-500 mb-6">We'll email you when something new matches.</p>
        <SavedSearchList
          searches={searches.map((s) => ({
            id: s.id,
            query: s.query,
            location: s.location,
            maxPriceKobo: s.maxPriceKobo
          }))}
        />
      </div>
    </BuyerProfileShell>
  );
}
