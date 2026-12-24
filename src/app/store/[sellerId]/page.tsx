import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import StorefrontView from "@/components/StorefrontView";

export default async function StorefrontPage({ params }: { params: Promise<{ sellerId: string }> }) {
  const { sellerId } = await params;

  // Resolve either a raw user id or a seller's chosen custom handle to the same page.
  const seller = await prisma.user.findFirst({
    where: { OR: [{ id: sellerId }, { customHandle: sellerId }] },
    select: { id: true }
  });

  if (!seller) notFound();

  return <StorefrontView sellerId={seller.id} />;
}
