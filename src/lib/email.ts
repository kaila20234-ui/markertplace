// Centralized transactional email. If RESEND_API_KEY isn't set (e.g. in local dev
// without a Resend account yet), this logs instead of throwing — so the rest of the
// app keeps working even before email is configured.
import { formatMoney } from "@/lib/currency";

const RESEND_API_URL = "https://api.resend.com/emails";
const FROM_ADDRESS = process.env.EMAIL_FROM || "Marketplace <notifications@yourdomain.com>";

const HTML_ESCAPE_MAP: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  "\"": "&quot;",
  "'": "&#39;"
};

export function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => HTML_ESCAPE_MAP[character]);
}

export async function sendEmail(params: { to: string; subject: string; html: string }) {
  if (!process.env.RESEND_API_KEY) {
    console.log(`[email:not-configured] Would send "${params.subject}" to ${params.to}`);
    return { skipped: true };
  }

  const res = await fetch(RESEND_API_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ from: FROM_ADDRESS, to: params.to, subject: params.subject, html: params.html })
  });

  if (!res.ok) {
    console.error(`Failed to send email "${params.subject}" to ${params.to}:`, await res.text());
  }

  return res.json();
}

function emailShell(bodyHtml: string) {
  return `
    <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto; color: #1b2723;">
      <h2 style="font-family: Georgia, serif;">Marketplace</h2>
      ${bodyHtml}
      <p style="font-size: 12px; color: #98a8a2; margin-top: 32px;">
        You're receiving this because of activity on your Marketplace account.
      </p>
    </div>
  `;
}

export const notify = {
  orderPaidToSeller: (sellerEmail: string, orderId: string) =>
    sendEmail({
      to: sellerEmail,
      subject: "You have a new order",
      html: emailShell(
        `<p>You've received a new order (#${escapeHtml(orderId.slice(-8))}). Payment is held securely in escrow — ship the item and mark it as shipped from your seller dashboard.</p>`
      )
    }),

  orderShippedToBuyer: (buyerEmail: string, orderId: string) =>
    sendEmail({
      to: buyerEmail,
      subject: "Your order has shipped",
      html: emailShell(
        `<p>Your order (#${escapeHtml(orderId.slice(-8))}) is on its way. Once it arrives, confirm delivery from your order page to release payment to the seller.</p>`
      )
    }),

  escrowReleasedToSeller: (sellerEmail: string, orderId: string) =>
    sendEmail({
      to: sellerEmail,
      subject: "Payment released to your account",
      html: emailShell(
        `<p>The buyer confirmed delivery for order #${escapeHtml(orderId.slice(-8))}. Your payment has been released to your payout account.</p>`
      )
    }),

  verificationDecision: (email: string, approved: boolean) =>
    sendEmail({
      to: email,
      subject: approved ? "You're verified!" : "Verification update",
      html: emailShell(
        approved
          ? `<p>Your verification has been approved. Your "✓ Verified" badge is now live across the platform.</p>`
          : `<p>We couldn't approve your verification submission. You can review and resubmit from your seller dashboard.</p>`
      )
    }),

  contactFormSubmission: (adminEmail: string, from: string, message: string) =>
    sendEmail({
      to: adminEmail,
      subject: "New contact form submission",
      html: emailShell(`<p><strong>From:</strong> ${escapeHtml(from)}</p><p>${escapeHtml(message)}</p>`)
    }),

  newListingFromFollowedStore: (followerEmail: string, sellerName: string, listingTitle: string, listingUrl: string) =>
    sendEmail({
      to: followerEmail,
      subject: `${sellerName} just listed something new`,
      html: emailShell(
        `<p>${escapeHtml(sellerName)}, a store you follow, just added "${escapeHtml(listingTitle)}".</p><p><a href="${escapeHtml(listingUrl)}">Take a look</a></p>`
      )
    }),

  listingExpiringSoon: (sellerEmail: string, listingTitle: string, listingUrl: string) =>
    sendEmail({
      to: sellerEmail,
      subject: `"${listingTitle}" expires in 3 days`,
      html: emailShell(
        `<p>Your listing "${escapeHtml(listingTitle)}" will expire in 3 days and stop showing up in search.</p><p><a href="${escapeHtml(listingUrl)}">Renew it</a> to keep it active.</p>`
      )
    }),

  listingExpired: (sellerEmail: string, listingTitle: string, listingUrl: string) =>
    sendEmail({
      to: sellerEmail,
      subject: `"${listingTitle}" has expired`,
      html: emailShell(
        `<p>Your listing "${escapeHtml(listingTitle)}" has expired and is no longer visible to buyers.</p><p><a href="${escapeHtml(listingUrl)}">Renew it</a> any time to bring it back.</p>`
      )
    }),

  savedSearchAlert: (buyerEmail: string, searchLabel: string, count: number, searchUrl: string) =>
    sendEmail({
      to: buyerEmail,
      subject: `${count} new listing${count > 1 ? "s" : ""} match "${searchLabel}"`,
      html: emailShell(
        `<p>${count} new listing${count > 1 ? "s" : ""} matching your saved search "${escapeHtml(searchLabel)}" ${count > 1 ? "have" : "has"} appeared.</p><p><a href="${escapeHtml(searchUrl)}">See them</a></p>`
      )
    }),

  newOffer: (sellerEmail: string, listingTitle: string, offerAmountKobo: number) =>
    sendEmail({
      to: sellerEmail,
      subject: "You've received an offer",
      html: emailShell(
        `<p>Someone offered ${escapeHtml(formatMoney(offerAmountKobo))} on "${escapeHtml(listingTitle)}". Review it from your seller dashboard.</p>`
      )
    }),

  offerResponse: (buyerEmail: string, listingTitle: string, decision: "accepted" | "rejected" | "countered", amountKobo?: number) =>
    sendEmail({
      to: buyerEmail,
      subject:
        decision === "accepted"
          ? "Your offer was accepted!"
          : decision === "countered"
            ? "You received a counter-offer"
            : "Your offer was declined",
      html: emailShell(
        decision === "accepted"
          ? `<p>Your offer on "${escapeHtml(listingTitle)}" was accepted. Complete checkout from your offers page to lock it in.</p>`
          : decision === "countered"
            ? `<p>The seller countered your offer on "${escapeHtml(listingTitle)}" at ${escapeHtml(formatMoney(amountKobo ?? 0))}. Review it from your offers page.</p>`
            : `<p>Your offer on "${escapeHtml(listingTitle)}" was declined.</p>`
      )
    })
};
