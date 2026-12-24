import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyDomainOwnership } from "@/lib/domain-verification";
import { requireApiRole } from "@/lib/account-access";

export async function POST() {
  const access = await requireApiRole("SELLER");
  if (!("userId" in access)) return access;
  const { userId } = access;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { customDomain: true, customDomainVerificationToken: true }
  });

  if (!user?.customDomain || !user.customDomainVerificationToken) {
    return NextResponse.json({ error: "Set a custom domain first." }, { status: 400 });
  }

  const verified = await verifyDomainOwnership(user.customDomain, user.customDomainVerificationToken);

  if (verified) {
    await prisma.user.update({ where: { id: userId }, data: { customDomainVerified: true } });
  }

  return NextResponse.json({
    verified,
    message: verified
      ? "Domain verified — your storefront is now live there."
      : "We couldn't find that TXT record yet. DNS changes can take a few minutes to an hour to propagate — try again shortly."
  });
}
