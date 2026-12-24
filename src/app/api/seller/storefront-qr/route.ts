import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateQrCodeForUrl } from "@/lib/qrcode";
import { storeUrl } from "@/lib/store-url";
import { requireApiRole } from "@/lib/account-access";

export async function GET() {
  const access = await requireApiRole("SELLER");
  if (!("userId" in access)) return access;
  const { userId } = access;

  const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, customHandle: true } });
  if (!user) return NextResponse.json({ error: "User not found." }, { status: 404 });

  const fullUrl = `${process.env.NEXTAUTH_URL}${storeUrl(user)}`;
  const qrCodeDataUrl = await generateQrCodeForUrl(fullUrl);

  return NextResponse.json({ qrCodeDataUrl, storeUrl: fullUrl });
}
