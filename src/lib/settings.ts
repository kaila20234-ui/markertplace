import { prisma } from "@/lib/prisma";

export async function getPlatformSettings() {
  const settings = await prisma.platformSettings.findUnique({ where: { id: "singleton" } });
  return (
    settings ?? {
      id: "singleton",
      commissionRate: 0.05,
      currencyCode: "NGN",
      currencySymbol: "\u20a6"
    }
  );
}
