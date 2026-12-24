import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function csvEscape(value: string | number) {
  const str = String(value);
  return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
}

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user || !(session.user as any).isAdmin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const status = req.nextUrl.searchParams.get("status");

  const orders = await prisma.order.findMany({
    where: status && status !== "ALL" ? { status: status as any } : {},
    include: {
      buyer: { select: { name: true, email: true } },
      items: { include: { listing: { select: { title: true } } } }
    },
    orderBy: { createdAt: "desc" }
  });

  const header = ["Order ID", "Date", "Buyer", "Buyer email", "Items", "Total (kobo)", "Commission (kobo)", "Discount (kobo)", "Status"];
  const rows = orders.map((o) => [
    o.id,
    o.createdAt.toISOString(),
    o.buyer.name,
    o.buyer.email,
    o.items.map((i) => i.listing.title).join(" | "),
    o.totalKobo,
    o.commissionKobo,
    o.discountKobo,
    o.status
  ]);

  const csv = [header, ...rows].map((row) => row.map(csvEscape).join(",")).join("\n");

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": `attachment; filename="orders-${new Date().toISOString().slice(0, 10)}.csv"`
    }
  });
}
