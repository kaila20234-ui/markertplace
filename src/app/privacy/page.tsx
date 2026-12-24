export const metadata = { title: "Privacy Policy | Marketplace" };

export default function PrivacyPage() {
  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="font-display text-2xl text-ink-900 mb-2">Privacy Policy</h1>
      <p className="text-xs text-ink-400 mb-8">Last updated: July 2026</p>

      <div className="space-y-6 text-sm text-ink-600 leading-relaxed">
        <section>
          <h2 className="font-display text-lg text-ink-900 mb-2">What we collect</h2>
          <p>
            Account details you provide (name, email, phone, location), listing content you
            publish, messages you send through in-app chat, order and payment records, and —
            if you choose to submit them — verification documents such as a national ID or
            business registration certificate.
          </p>
        </section>

        <section>
          <h2 className="font-display text-lg text-ink-900 mb-2">How we use it</h2>
          <p>
            To operate the marketplace: matching buyers with sellers, processing escrow
            payments through Paystack, delivering order and chat notifications, showing your
            verification badge if approved, and investigating reports or disputes.
          </p>
        </section>

        <section>
          <h2 className="font-display text-lg text-ink-900 mb-2">Who sees your data</h2>
          <p>
            Your name and location are visible on your public storefront. Your email and phone
            are shared with a buyer or seller only once you're both party to an order or
            conversation. Verification documents are visible only to platform administrators
            reviewing your request.
          </p>
        </section>

        <section>
          <h2 className="font-display text-lg text-ink-900 mb-2">Payment data</h2>
          <p>
            Card and bank details are handled directly by Paystack — we never store your card
            number. We store your bank account number and Paystack recipient code only if
            you've added a payout account as a seller.
          </p>
        </section>

        <section>
          <h2 className="font-display text-lg text-ink-900 mb-2">Your choices</h2>
          <p>
            You can edit or remove your listings at any time, and you can request account
            deletion by contacting support. Verification documents are deleted upon request
            once a review is complete.
          </p>
        </section>

        <p className="text-xs text-ink-400 pt-4">
          This is placeholder legal content generated for this project and has not been
          reviewed by a lawyer. Have counsel review and finalize before launch — particularly
          around NDPR (Nigeria Data Protection Regulation) compliance.
        </p>
      </div>
    </div>
  );
}
