import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { notify } from "@/lib/email";

const schema = z.object({ email: z.string().email(), message: z.string().min(5) });

export async function POST(req: NextRequest) {
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const adminEmail = process.env.ADMIN_EMAIL || "admin@yourdomain.com";
  await notify.contactFormSubmission(adminEmail, parsed.data.email, parsed.data.message);

  return NextResponse.json({ sent: true });
}
