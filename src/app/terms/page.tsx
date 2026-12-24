export const metadata = { title: "Terms of Service | Marketplace" };

export default function TermsPage() {
  return (
    <div className="max-w-2xl mx-auto prose-sm">
      <h1 className="font-display text-2xl text-ink-900 mb-2">Terms of Service</h1>
      <p className="text-xs text-ink-400 mb-8">Last updated: July 2026</p>

      <div className="space-y-6 text-sm text-ink-600 leading-relaxed">
        <section>
          <h2 className="font-display text-lg text-ink-900 mb-2">1. What this platform is</h2>
          <p>
            Marketplace is a venue where individuals and companies ("sellers") list physical
            products for sale to other users ("buyers"). We are not the seller of record for
            any listing — sellers are solely responsible for the accuracy of their listings
            and for fulfilling orders.
          </p>
        </section>

        <section>
          <h2 className="font-display text-lg text-ink-900 mb-2">2. Accounts</h2>
          <p>
            One account type covers both buying and selling; individuals and registered
            businesses use the same registration flow. You're responsible for keeping your
            login credentials secure and for all activity under your account.
          </p>
        </section>

        <section>
          <h2 className="font-display text-lg text-ink-900 mb-2">3. Escrow payments</h2>
          <p>
            When a buyer checks out, payment is held by the platform until the buyer confirms
            delivery, or until an automatic release window passes. Sellers are paid the order
            total minus the platform commission, sent to the payout account they provide.
            Delivery itself is arranged directly between buyer and seller — the platform is
            not a courier and does not guarantee delivery timelines.
          </p>
        </section>

        <section>
          <h2 className="font-display text-lg text-ink-900 mb-2">4. Subscriptions and commission</h2>
          <p>
            Sellers may subscribe to paid plans for additional active listings and visibility.
            Subscription fees are billed monthly. A commission percentage, shown at checkout
            and configurable by the platform, is deducted from each completed sale.
          </p>
        </section>

        <section>
          <h2 className="font-display text-lg text-ink-900 mb-2">5. Prohibited listings</h2>
          <p>
            Illegal goods, counterfeit items, hazardous materials, and anything that violates
            applicable Nigerian law may not be listed. The platform may remove listings and
            suspend accounts that violate this policy, with or without notice.
          </p>
        </section>

        <section>
          <h2 className="font-display text-lg text-ink-900 mb-2">6. Disputes</h2>
          <p>
            If a buyer and seller cannot resolve an issue directly, either party may raise a
            dispute. The platform will review the order and may release escrowed funds to the
            seller or refund the buyer, at its discretion, based on the evidence provided.
          </p>
        </section>

        <section>
          <h2 className="font-display text-lg text-ink-900 mb-2">7. Changes to these terms</h2>
          <p>
            We may update these terms from time to time. Continued use of the platform after a
            change means you accept the updated terms.
          </p>
        </section>

        <p className="text-xs text-ink-400 pt-4">
          This is placeholder legal content generated for this project and has not been
          reviewed by a lawyer. Have counsel review and finalize before launch.
        </p>
      </div>
    </div>
  );
}
