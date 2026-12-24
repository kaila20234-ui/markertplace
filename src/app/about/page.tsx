export const metadata = { title: "About | Marketplace" };

export default function AboutPage() {
  return (
    <div className="max-w-2xl mx-auto">
      <p className="text-brass-600 text-xs tracking-[0.2em] uppercase mb-2">About us</p>
      <h1 className="font-display text-2xl text-ink-900 mb-6">Buy and sell with confidence</h1>
      <div className="space-y-4 text-sm text-ink-600 leading-relaxed">
        <p>
          Marketplace started with a simple idea: buying and selling online in Nigeria
          shouldn't mean gambling on whether the other person is real, and it shouldn't mean
          sending money and hoping for the best.
        </p>
        <p>
          Every purchase made here is protected by escrow — your payment stays with us until
          you've confirmed you actually received what you ordered. Every seller, individual or
          registered business, lists under the same rules. And a small platform commission on
          each sale means our incentives are aligned with getting your order to you, not just
          taking a subscription fee and walking away.
        </p>
        <p>
          We're starting in Nigeria, with plans to grow — but the goal stays the same
          wherever we go: make buying and selling safe enough that you don't have to think
          twice.
        </p>
      </div>
    </div>
  );
}
