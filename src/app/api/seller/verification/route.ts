import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/account-access";

const schema = z.object({
  docType: z.enum(["national_id", "cac_certificate"]),
  fileUrl: z.string().url()
});

export async function POST(req: NextRequest) {
  const access = await requireApiRole("SELLER");
  if (!("userId" in access)) return access;

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const { userId } = access;

  const doc = await prisma.verificationDocument.upsert({
    where: { userId },
    update: { ...parsed.data, status: "PENDING", submittedAt: new Date(), reviewedAt: null },
    create: { userId, ...parsed.data }
  });

  return NextResponse.json(doc, { status: 201 });
}
