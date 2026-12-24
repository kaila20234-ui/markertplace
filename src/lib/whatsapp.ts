// Uses Meta's WhatsApp Cloud API directly (the standard, widely-documented option) rather
// than a third party — a WhatsApp Business number and app must be set up in Meta's
// developer console first. Falls back to console logging if unconfigured, same pattern
// as email/SMS elsewhere in this app.

const GRAPH_API_URL = "https://graph.facebook.com/v20.0";

async function callWhatsAppApi(body: object) {
  if (!process.env.WHATSAPP_PHONE_NUMBER_ID || !process.env.WHATSAPP_ACCESS_TOKEN) {
    console.log("[whatsapp:not-configured] Would send:", JSON.stringify(body));
    return { skipped: true };
  }

  const res = await fetch(`${GRAPH_API_URL}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.WHATSAPP_ACCESS_TOKEN}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ messaging_product: "whatsapp", ...body })
  });

  if (!res.ok) console.error("WhatsApp send failed:", await res.text());
  return res.json();
}

export function sendWhatsAppText(to: string, text: string) {
  return callWhatsAppApi({ to, type: "text", text: { body: text } });
}

// Interactive list messages are WhatsApp's native "menu" UI — up to 10 tappable rows,
// which is what powers browsing categories/listings without the buyer typing anything.
export function sendWhatsAppList(params: {
  to: string;
  bodyText: string;
  buttonLabel: string;
  sections: { title: string; rows: { id: string; title: string; description?: string }[] }[];
}) {
  return callWhatsAppApi({
    to: params.to,
    type: "interactive",
    interactive: {
      type: "list",
      body: { text: params.bodyText },
      action: { button: params.buttonLabel, sections: params.sections }
    }
  });
}

export function sendWhatsAppProductCard(params: { to: string; title: string; priceLabel: string; url: string; imageUrl?: string }) {
  const caption = `*${params.title}*\n${params.priceLabel}\n\nView and buy: ${params.url}`;
  if (params.imageUrl) {
    return callWhatsAppApi({ to: params.to, type: "image", image: { link: params.imageUrl, caption } });
  }
  return sendWhatsAppText(params.to, caption);
}
