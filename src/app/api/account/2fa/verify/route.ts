import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { verifyTwoFactorToken } from "@/lib/two-factor";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const userId = (session.user as any).id as string;

  const { token } = await req.json();
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { twoFactorSecret: true } });

  if (!user?.twoFactorSecret) {
    return NextResponse.json({ error: "Start setup first." }, { status: 400 });
  }
  if (!verifyTwoFactorToken(user.twoFactorSecret, token)) {
    return NextResponse.json({ error: "That code isn't right. Check your authenticator app and try again." }, { status: 400 });
  }

  await prisma.user.update({ where: { id: userId }, data: { twoFactorEnabled: true } });
  return NextResponse.json({ enabled: true });
}
