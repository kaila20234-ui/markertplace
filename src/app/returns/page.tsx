export const metadata = { title: "Returns & Refunds | Marketplace" };

export default function ReturnsPage() {
  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="font-display text-2xl text-ink-900 mb-2">Returns & Refunds</h1>
      <p className="text-xs text-ink-400 mb-8">Last updated: July 2026</p>

      <div className="space-y-6 text-sm text-ink-600 leading-relaxed">
        <section>
          <h2 className="font-display text-lg text-ink-900 mb-2">How escrow protects you</h2>
          <p>
            Your payment is held by the platform, not sent to the seller immediately. It's
            only released once you confirm you've received your order as described — or
            automatically after the review window if you don't respond.
          </p>
        </section>

        <section>
          <h2 className="font-display text-lg text-ink-900 mb-2">If something's wrong</h2>
          <p>
            Before confirming delivery, check that the item matches the listing. If it
            doesn't — wrong item, damaged, not as described, or never arrived — don't confirm.
            Instead, raise a dispute from your order page and explain what happened.
          </p>
        </section>

        <section>
          <h2 className="font-display text-lg text-ink-900 mb-2">What happens next</h2>
          <p>
            A platform administrator reviews the dispute and the order details, and decides
            whether to release the payment to the seller or refund you in full. We may reach
            out to both parties for more information before deciding.
          </p>
        </section>

        <section>
          <h2 className="font-display text-lg text-ink-900 mb-2">Physical returns</h2>
          <p>
            Whether an item can be physically returned to the seller (versus a refund without
            return) is arranged directly between buyer and seller as part of dispute
            resolution — this varies by seller and item type.
          </p>
        </section>

        <p className="text-xs text-ink-400 pt-4">
          This is placeholder policy content generated for this project. Review and adapt it to
          match your actual dispute-resolution process before launch.
        </p>
      </div>
    </div>
  );
}
