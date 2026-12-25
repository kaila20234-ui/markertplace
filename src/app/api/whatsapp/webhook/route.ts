import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendWhatsAppText, sendWhatsAppList, sendWhatsAppProductCard } from "@/lib/whatsapp";
import { formatMoney, getCurrencyCode } from "@/lib/currency";
import { isValidWhatsAppSignature } from "@/lib/whatsapp-webhook";

// Meta requires this GET handshake once, when you first configure the webhook URL
// in the developer console — it echoes back a challenge to prove you control the URL.
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");

  if (mode === "subscribe" && token === process.env.WHATSAPP_VERIFY_TOKEN) {
    return new NextResponse(challenge, { status: 200 });
  }
  return NextResponse.json({ error: "Verification failed." }, { status: 403 });
}

export async function POST(req: NextRequest) {
  const appSecret = process.env.WHATSAPP_APP_SECRET;
  if (!appSecret) {
    console.error("WHATSAPP_APP_SECRET is not configured; rejecting webhook request.");
    return NextResponse.json({ error: "Webhook is not configured." }, { status: 503 });
  }

  const rawBody = await req.text();
  if (!isValidWhatsAppSignature(rawBody, req.headers.get("x-hub-signature-256"), appSecret)) {
    return NextResponse.json({ error: "Invalid signature." }, { status: 401 });
  }

  let body: any;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const message = body?.entry?.[0]?.changes?.[0]?.value?.messages?.[0];
  if (!message) return NextResponse.json({ received: true }); // status callbacks, etc.

  const from = message.from as string; // phone number, international format, no "+"
  const text = message.text?.body?.trim();
  const listReplyId = message.interactive?.list_reply?.id as string | undefined;

  await handleIncomingMessage(from, text, listReplyId);

  return NextResponse.json({ received: true });
}

async function handleIncomingMessage(phone: string, text: string | undefined, listReplyId: string | undefined) {
  const session = await prisma.whatsAppSession.upsert({
    where: { phone },
    update: {},
    create: { phone }
  });

  // A category was tapped from the main menu.
  if (listReplyId?.startsWith("cat_")) {
    const categoryId = listReplyId.replace("cat_", "");
    await showListingsInCategory(phone, categoryId);
    await prisma.whatsAppSession.update({ where: { phone }, data: { currentState: "BROWSING_CATEGORY", categoryId } });
    return;
  }

  // A specific listing was tapped from the category list.
  if (listReplyId?.startsWith("listing_")) {
    const listingId = listReplyId.replace("listing_", "");
    await sendListingCard(phone, listingId);
    return;
  }

  const normalized = (text ?? "").toLowerCase();
  if (normalized === "menu" || normalized === "hi" || normalized === "hello" || normalized === "start" || !text) {
    await sendMainMenu(phone);
    await prisma.whatsAppSession.update({ where: { phone }, data: { currentState: "MENU", categoryId: null } });
    return;
  }

  // Anything else is treated as a search query.
  await sendSearchResults(phone, text);
}

async function sendMainMenu(phone: string) {
  const categories = await prisma.category.findMany({ where: { parentId: null }, take: 10 });
  await sendWhatsAppList({
    to: phone,
    bodyText: "Welcome to Marketplace! Browse a category, or just type what you're looking for.",
    buttonLabel: "Browse categories",
    sections: [
      {
        title: "Categories",
        rows: categories.map((c) => ({ id: `cat_${c.id}`, title: c.name }))
      }
    ]
  });
}

async function showListingsInCategory(phone: string, categoryId: string) {
  const listings = await prisma.listing.findMany({
    where: { categoryId, status: "ACTIVE" },
    orderBy: [{ isBoosted: "desc" }, { createdAt: "desc" }],
    take: 10
  });

  if (listings.length === 0) {
    await sendWhatsAppText(phone, "No listings in that category right now. Type 'menu' to go back.");
    return;
  }

  const currencyCode = await getCurrencyCode();
  await sendWhatsAppList({
    to: phone,
    bodyText: "Here's what's available — tap one to view it:",
    buttonLabel: "View listings",
    sections: [
      {
        title: "Listings",
        rows: listings.map((l) => ({
          id: `listing_${l.id}`,
          title: l.title.slice(0, 24),
          description: formatMoney(l.priceKobo, currencyCode)
        }))
      }
    ]
  });
}

async function sendSearchResults(phone: string, query: string) {
  const listings = await prisma.listing.findMany({
    where: {
      status: "ACTIVE",
      OR: [{ title: { contains: query, mode: "insensitive" } }, { description: { contains: query, mode: "insensitive" } }]
    },
    take: 5
  });

  if (listings.length === 0) {
    await sendWhatsAppText(phone, `No results for "${query}". Type 'menu' to browse categories instead.`);
    return;
  }

  const currencyCode = await getCurrencyCode();
  await sendWhatsAppList({
    to: phone,
    bodyText: `Found ${listings.length} result(s) for "${query}":`,
    buttonLabel: "View results",
    sections: [
      {
        title: "Search results",
        rows: listings.map((l) => ({
          id: `listing_${l.id}`,
          title: l.title.slice(0, 24),
          description: formatMoney(l.priceKobo, currencyCode)
        }))
      }
    ]
  });
}

async function sendListingCard(phone: string, listingId: string) {
  const listing = await prisma.listing.findUnique({
    where: { id: listingId },
    include: { images: { take: 1, orderBy: { position: "asc" } } }
  });
  if (!listing) {
    await sendWhatsAppText(phone, "That listing isn't available anymore.");
    return;
  }

  const currencyCode = await getCurrencyCode();
  await sendWhatsAppProductCard({
    to: phone,
    title: listing.title,
    priceLabel: formatMoney(listing.priceKobo, currencyCode),
    url: `${process.env.NEXTAUTH_URL}/listings/${listing.slug}`,
    imageUrl: listing.images[0]?.url
  });
  await sendWhatsAppText(phone, "Tap the link above to view photos, message the seller, or buy securely via escrow. Type 'menu' to keep browsing.");
}
