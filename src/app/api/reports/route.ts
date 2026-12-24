import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const schema = z
  .object({
    targetListingId: z.string().optional(),
    targetUserId: z.string().optional(),
    reason: z.string().min(3),
    details: z.string().optional()
  })
  .refine((data) => Boolean(data.targetListingId) !== Boolean(data.targetUserId), {
    message: "Report exactly one of a listing or a user."
  });

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const reporterId = (session.user as any).id as string;

  const report = await prisma.report.create({
    data: { reporterId, ...parsed.data }
  });

  return NextResponse.json(report, { status: 201 });
}
