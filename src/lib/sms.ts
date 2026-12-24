// Termii is a Nigeria-focused SMS/WhatsApp API — widely used by Nigerian fintech and
// marketplace apps specifically because it handles local carrier routing well.
// This follows the exact same "log if unconfigured" pattern as lib/email.ts.

const TERMII_API_URL = "https://api.ng.termii.com/api/sms/send";

export async function sendSms(to: string, message: string) {
  if (!process.env.TERMII_API_KEY) {
    console.log(`[sms:not-configured] Would send to ${to}: ${message}`);
    return { skipped: true };
  }

  // Termii expects local Nigerian numbers in international format without the leading 0.
  const formattedTo = to.startsWith("0") ? `234${to.slice(1)}` : to;

  const res = await fetch(TERMII_API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      to: formattedTo,
      from: process.env.TERMII_SENDER_ID || "Marketplace",
      sms: message,
      type: "plain",
      channel: "generic",
      api_key: process.env.TERMII_API_KEY
    })
  });

  if (!res.ok) {
    console.error(`Failed to send SMS to ${to}:`, await res.text());
  }

  return res.json();
}

export const smsNotify = {
  orderPaidToSeller: (phone: string, orderId: string) =>
    sendSms(phone, `Marketplace: You have a new order (#${orderId.slice(-8)}). Check your seller dashboard to ship it.`),

  orderShippedToBuyer: (phone: string, orderId: string) =>
    sendSms(phone, `Marketplace: Your order (#${orderId.slice(-8)}) has shipped. Confirm delivery once it arrives to release payment.`),

  escrowReleasedToSeller: (phone: string, orderId: string) =>
    sendSms(phone, `Marketplace: Payment for order #${orderId.slice(-8)} has been released to your account.`)
};
