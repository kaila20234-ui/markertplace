import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";

export async function getWhiteLabelSeller() {
  const host = (await headers()).get("host")?.split(":")[0];
  if (!host) return null;

  return prisma.user.findFirst({
    where: { customDomain: host, customDomainVerified: true },
    select: { id: true, name: true, accentColor: true, customHandle: true }
  });
}
