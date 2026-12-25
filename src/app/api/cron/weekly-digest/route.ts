import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { escapeHtml, sendEmail } from "@/lib/email";

export async function POST(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  if (!process.env.CRON_SECRET || authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const users = await prisma.user.findMany({
    where: { isSuspended: false },
    select: { id: true, name: true, email: true }
  });

  let sentCount = 0;

  for (const user of users) {
    const [followedStoresListings, offersAwaitingResponse, unansweredQuestions] = await Promise.all([
      prisma.listing.findMany({
        where: {
          status: "ACTIVE",
          createdAt: { gte: weekAgo },
          seller: { followers: { some: { followerId: user.id } } }
        },
        select: { title: true, slug: true },
        take: 5
      }),
      prisma.offer.count({
        where: {
          status: "COUNTERED",
          buyerId: user.id,
          expiresAt: { gte: new Date() }
        }
      }),
      prisma.listingQuestion.count({
        where: { answerText: null, listing: { sellerId: user.id } }
      })
    ]);

    if (followedStoresListings.length === 0 && offersAwaitingResponse === 0 && unansweredQuestions === 0) {
      continue; // nothing worth emailing about this week
    }

    const sections: string[] = [];
    if (followedStoresListings.length > 0) {
      const items = followedStoresListings
        .map(
          (l) =>
            `<li><a href="${escapeHtml(`${process.env.NEXTAUTH_URL}/listings/${l.slug}`)}">${escapeHtml(l.title)}</a></li>`
        )
        .join("");
      sections.push(`<p>New from stores you follow:</p><ul>${items}</ul>`);
    }
    if (offersAwaitingResponse > 0) {
      sections.push(
        `<p>You have ${offersAwaitingResponse} seller counter-offer(s) waiting on your response — <a href="${process.env.NEXTAUTH_URL}/offers">view offers</a>.</p>`
      );
    }
    if (unansweredQuestions > 0) {
      sections.push(`<p>${unansweredQuestions} buyer question(s) on your listings still need an answer.</p>`);
    }

    await sendEmail({
      to: user.email,
      subject: "Your weekly Marketplace roundup",
      html: sections.join("")
    }).catch(() => {});
    sentCount++;
  }

  return NextResponse.json({ sent: sentCount, checked: users.length });
}

export async function GET(req: NextRequest) {
  return POST(req);
}
