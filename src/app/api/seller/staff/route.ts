import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { escapeHtml, sendEmail } from "@/lib/email";
import { requireApiRole } from "@/lib/account-access";

export async function GET() {
  const access = await requireApiRole("SELLER");
  if (!("userId" in access)) return access;
  const { userId } = access;

  const [myStaff, storesIManage] = await Promise.all([
    prisma.storeStaff.findMany({
      where: { ownerId: userId },
      include: { staffUser: { select: { name: true, email: true } } },
      orderBy: { createdAt: "desc" }
    }),
    prisma.storeStaff.findMany({
      where: { staffUserId: userId },
      include: { owner: { select: { id: true, name: true } } },
      orderBy: { createdAt: "desc" }
    })
  ]);

  return NextResponse.json({ myStaff, storesIManage });
}

export async function POST(req: NextRequest) {
  const access = await requireApiRole("SELLER");
  if (!("userId" in access)) return access;
  const { userId: ownerId } = access;

  const { email, role } = await req.json();
  if (!email) return NextResponse.json({ error: "Enter the staff member's email." }, { status: 400 });

  const staffUser = await prisma.user.findUnique({ where: { email } });
  if (!staffUser) {
    return NextResponse.json({ error: "No account found with that email — they need to sign up first." }, { status: 404 });
  }
  if (staffUser.role !== "SELLER") {
    return NextResponse.json({ error: "Store staff need a separate seller account." }, { status: 400 });
  }
  if (staffUser.id === ownerId) {
    return NextResponse.json({ error: "You can't add yourself as staff." }, { status: 400 });
  }

  try {
    const membership = await prisma.storeStaff.create({
      data: { ownerId, staffUserId: staffUser.id, role: role === "MANAGER" ? "MANAGER" : "STAFF" }
    });
    const owner = await prisma.user.findUnique({ where: { id: ownerId }, select: { name: true } });
    sendEmail({
      to: staffUser.email,
      subject: `${owner?.name} invited you to help manage their store`,
      html: `<p>${escapeHtml(owner?.name ?? "A seller")} invited you to help manage their store on Marketplace. <a href="${escapeHtml(`${process.env.NEXTAUTH_URL}/dashboard/seller/staff`)}">Accept the invite</a>.</p>`
    }).catch(() => {});
    return NextResponse.json(membership, { status: 201 });
  } catch {
    return NextResponse.json({ error: "That person is already staff on your store." }, { status: 409 });
  }
}
