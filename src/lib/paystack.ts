import crypto from "crypto";

const PAYSTACK_BASE_URL = "https://api.paystack.co";

// Starts a payment: the buyer pays this amount, and it lands in escrow
// (your platform's Paystack balance) until you release it to the seller.
export async function initializePayment(params: {
  email: string;
  amountKobo: number;
  reference: string;
  callbackUrl: string;
  planCode?: string; // when set, a successful charge auto-creates a recurring subscription
}) {
  const res = await fetch(`${PAYSTACK_BASE_URL}/transaction/initialize`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      email: params.email,
      amount: params.amountKobo,
      reference: params.reference,
      callback_url: params.callbackUrl,
      ...(params.planCode && { plan: params.planCode })
    })
  });

  if (!res.ok) throw new Error("Failed to initialize Paystack payment");
  return res.json() as Promise<{
    status: boolean;
    data: { authorization_url: string; access_code: string; reference: string };
  }>;
}

// Creates a recurring billing plan on Paystack for one of our subscription tiers.
// Called lazily the first time someone subscribes to a paid plan; the resulting
// code is cached on our Plan row so we only ever create it once per plan.
export async function createPaystackPlan(params: { name: string; amountKobo: number }) {
  const res = await fetch(`${PAYSTACK_BASE_URL}/plan`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ name: params.name, amount: params.amountKobo, interval: "monthly" })
  });
  if (!res.ok) throw new Error("Failed to create Paystack plan");
  return res.json() as Promise<{ status: boolean; data: { plan_code: string } }>;
}

// Cancels a recurring subscription on Paystack's side — call this when a seller
// downgrades or when an admin needs to stop future billing.
export async function disablePaystackSubscription(params: { subscriptionCode: string; emailToken: string }) {
  const res = await fetch(`${PAYSTACK_BASE_URL}/subscription/disable`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ code: params.subscriptionCode, token: params.emailToken })
  });
  if (!res.ok) throw new Error("Failed to cancel Paystack subscription");
  return res.json();
}

export async function verifyPayment(reference: string) {
  const res = await fetch(`${PAYSTACK_BASE_URL}/transaction/verify/${reference}`, {
    headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` }
  });
  if (!res.ok) throw new Error("Failed to verify Paystack payment");
  return res.json() as Promise<{ status: boolean; data: { status: string; amount: number } }>;
}

// Registers a seller's bank account with Paystack so escrow release can pay them directly.
export async function createTransferRecipient(params: {
  name: string;
  accountNumber: string;
  bankCode: string;
}) {
  const res = await fetch(`${PAYSTACK_BASE_URL}/transferrecipient`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      type: "nuban",
      name: params.name,
      account_number: params.accountNumber,
      bank_code: params.bankCode,
      currency: "NGN"
    })
  });
  if (!res.ok) throw new Error("Failed to create Paystack transfer recipient");
  return res.json() as Promise<{ status: boolean; data: { recipient_code: string } }>;
}

// Sends money from your Paystack balance to the seller's bank account —
// call this on escrow release, after commission has been deducted.
export async function initiateTransfer(params: {
  amountKobo: number;
  recipientCode: string;
  reason: string;
}) {
  const res = await fetch(`${PAYSTACK_BASE_URL}/transfer`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      source: "balance",
      amount: params.amountKobo,
      recipient: params.recipientCode,
      reason: params.reason
    })
  });
  if (!res.ok) throw new Error("Failed to initiate Paystack transfer");
  return res.json();
}

// Refunds the buyer in full — used when admin resolves a dispute in the buyer's favor.
export async function refundTransaction(reference: string) {
  const res = await fetch(`${PAYSTACK_BASE_URL}/refund`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ transaction: reference })
  });
  if (!res.ok) throw new Error("Failed to initiate Paystack refund");
  return res.json();
}

// Verifies that a webhook actually came from Paystack, not a spoofed request.
export function isValidPaystackSignature(rawBody: string, signatureHeader: string | null) {
  if (!signatureHeader) return false;
  const hash = crypto
    .createHmac("sha512", process.env.PAYSTACK_SECRET_KEY || "")
    .update(rawBody)
    .digest("hex");
  return hash === signatureHeader;
}
