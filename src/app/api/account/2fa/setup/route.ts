import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateTwoFactorSecret, generateQrCodeDataUrl } from "@/lib/two-factor";

export async function POST() {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const userId = (session.user as any).id as string;

  const secret = generateTwoFactorSecret();
  // Stored but not "enabled" yet — /verify flips twoFactorEnabled once they prove
  // they actually scanned it and can generate valid codes.
  await prisma.user.update({ where: { id: userId }, data: { twoFactorSecret: secret, twoFactorEnabled: false } });

  const qrCodeDataUrl = await generateQrCodeDataUrl(session.user.email!, secret);

  return NextResponse.json({ secret, qrCodeDataUrl });
}
