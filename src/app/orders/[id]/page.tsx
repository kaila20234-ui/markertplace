import { notFound, redirect } from "next/navigation";
import Image from "next/image";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatMoney as formatNaira } from "@/lib/format-money";
import { getCurrencyCode } from "@/lib/currency";
import ConfirmDeliveryButton from "@/components/ConfirmDeliveryButton";
import DisputeButton from "@/components/DisputeButton";
import ReturnRequestButton from "@/components/ReturnRequestButton";
import ReturnRequestResponse from "@/components/ReturnRequestResponse";
import ReviewForm from "@/components/ReviewForm";
import DisputeChat from "@/components/DisputeChat";
import ShipOrderButton from "@/components/ShipOrderButton";
import RequestBalanceButton from "@/components/RequestBalanceButton";
import BuyerProfileShell from "@/components/BuyerProfileShell";

const STEPS = ["PENDING_PAYMENT", "PAID_IN_ESCROW", "SHIPPED", "RELEASED"];

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/sign-in");
  const userId = (session.user as any).id as string;
  const isAdmin = Boolean((session.user as any).isAdmin);

  const [order, currencyCode] = await Promise.all([
    prisma.order.findUnique({
      where: { id },
      include: {
        items: { include: { listing: { include: { images: { take: 1 } } } } },
        escrow: true,
        review: true,
        installments: true,
        pickupPoint: true,
        returnRequest: true
      }
    }),
    getCurrencyCode()
  ]);

  if (!order) notFound();

  // Only the buyer, one of the sellers with an item in this order, or an admin may
  // view it — order pages contain the delivery address and payment details, so this
  // isn't optional.
  const isBuyer = order.buyerId === userId;
  const isSeller = order.items.some((item) => item.listing.sellerId === userId);
  if (!isBuyer && !isSeller && !isAdmin) notFound();

  // PARTIALLY_PAID isn't one of the four main timeline steps — it sits between
  // "Payment" and "Escrow held" for an installment order, so it's shown as a
  // dedicated banner instead of forcing it into the standard progress bar.
  const currentStepIndex = order.status === "PARTIALLY_PAID" ? 0 : STEPS.indexOf(order.status);
  const balance = order.installments.find((i) => i.kind === "BALANCE");

  return (
    <BuyerProfileShell activeHref="/orders">
      <div className="max-w-2xl mx-auto">
      <p className="text-xs text-ink-400 uppercase tracking-wide">Order #{order.id.slice(-8)}</p>
      <h1 className="font-display text-2xl text-ink-900 mt-1 mb-6">Order status</h1>

      <div className="card p-5 mb-6">
        <div className="flex items-center justify-between">
          {STEPS.map((step, i) => (
            <div key={step} className="flex-1 flex flex-col items-center relative">
              {i > 0 && (
                <div
                  className={`absolute top-3 right-1/2 w-full h-0.5 -z-0 ${
                    i <= currentStepIndex ? "bg-brass-400" : "bg-ink-100"
                  }`}
                />
              )}
              <div
                className={`h-6 w-6 rounded-full z-10 flex items-center justify-center text-[10px] font-medium ${
                  i <= currentStepIndex ? "bg-brass-400 text-ink-900" : "bg-ink-100 text-ink-400"
                }`}
              >
                {i + 1}
              </div>
              <p className="text-[11px] text-ink-500 mt-2 text-center">
                {step === "PENDING_PAYMENT" && "Payment"}
                {step === "PAID_IN_ESCROW" && "Escrow held"}
                {step === "SHIPPED" && "Shipped"}
                {step === "RELEASED" && "Complete"}
              </p>
            </div>
          ))}
        </div>
      </div>

      {order.status === "PARTIALLY_PAID" && (
        <div className="card p-5 mb-6 bg-brass-50 border-brass-200">
          <p className="text-sm text-brass-700 mb-3">
            {balance?.paystackRef
              ? "Deposit is paid and the balance has been requested."
              : "Deposit is paid. " + (isSeller ? "Request the balance once you're ready to fulfill this order." : "The seller will request the remaining balance once they're ready to fulfill your order.")}
          </p>
          {isSeller && !balance?.paystackRef && <RequestBalanceButton orderId={order.id} />}
        </div>
      )}

      {order.deliveryMethod === "PICKUP" && order.pickupPoint && (
        <div className="card p-4 mb-6">
          <p className="text-xs text-ink-400 uppercase tracking-wide mb-1">Pickup location</p>
          <p className="text-sm text-ink-800">{order.pickupPoint.name}</p>
          <p className="text-xs text-ink-500">{order.pickupPoint.address}</p>
        </div>
      )}

      {order.shipmentPhotoUrl && (
        <div className="card p-4 mb-6">
          <p className="text-xs text-ink-400 uppercase tracking-wide mb-2">Photo taken before shipping</p>
          <div className="h-40 w-40 rounded-lg overflow-hidden relative bg-ink-50">
            <Image src={order.shipmentPhotoUrl} alt="Item before shipping" fill className="object-cover" />
          </div>
        </div>
      )}

      {order.trackingNumber && (
        <div className="card p-4 mb-6">
          <p className="text-xs text-ink-400 uppercase tracking-wide mb-1">Tracking</p>
          <p className="text-sm text-ink-800">
            {order.courierName ?? "Courier"} · {order.trackingNumber}
          </p>
          {order.trackingUrl && (
            <a href={order.trackingUrl} target="_blank" rel="noreferrer" className="text-xs text-brass-600 underline">
              Track this package →
            </a>
          )}
        </div>
      )}

      <div className="card p-5 space-y-3 mb-6">
        {order.items.map((item) => (
          <div key={item.id} className="flex justify-between text-sm">
            <span className="text-ink-700">
              {item.listing.title} × {item.quantity}
            </span>
            <span className="text-ink-900">{formatNaira(item.priceKobo * item.quantity, currencyCode)}</span>
          </div>
        ))}
        <div className="border-t border-ink-100 pt-3 flex justify-between text-sm font-medium">
          <span>Total</span>
          <span>{formatNaira(order.totalKobo, currencyCode)}</span>
        </div>
      </div>

      {isSeller && order.status === "PAID_IN_ESCROW" && (
        <div className="card p-5 bg-ink-50 border-ink-200 mb-6">
          <p className="text-sm text-ink-700 mb-3">Ready to send this order?</p>
          <ShipOrderButton orderId={order.id} />
        </div>
      )}

      {isBuyer && (order.status === "PAID_IN_ESCROW" || order.status === "SHIPPED") && (
        <div className="card p-5 bg-ink-50 border-ink-200 mb-6">
          <p className="text-sm text-ink-700 mb-3">
            Received your order and happy with it? Confirming releases payment to the seller.
          </p>
          <ConfirmDeliveryButton orderId={order.id} />
          <DisputeButton orderId={order.id} />
          {!order.returnRequest && <ReturnRequestButton orderId={order.id} />}
        </div>
      )}

      {order.returnRequest && (
        <div className="card p-5 mb-6 bg-brass-50 border-brass-200">
          <p className="text-sm text-brass-700 mb-1">
            Return request: <span className="font-medium">{order.returnRequest.status.toLowerCase()}</span>
          </p>
          <p className="text-xs text-brass-600 mb-2">"{order.returnRequest.reason}"</p>
          {order.returnRequest.sellerNote && (
            <p className="text-xs text-ink-600">Seller note: "{order.returnRequest.sellerNote}"</p>
          )}
          {isSeller && order.returnRequest.status === "REQUESTED" && (
            <ReturnRequestResponse orderId={order.id} />
          )}
        </div>
      )}

      {order.status === "RELEASED" && (
        <div className="space-y-4">
          <p className="text-sm text-ink-500 text-center">
            This order is complete. Payment has been released to the seller. Thank you for shopping with us.
          </p>
          {isBuyer && !order.review && <ReviewForm orderId={order.id} />}
        </div>
      )}

      {order.status === "DISPUTED" && (
        <div className="mt-6">
          <DisputeChat orderId={order.id} />
        </div>
      )}
      </div>
    </BuyerProfileShell>
  );
}
