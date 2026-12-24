import Link from "next/link";

export default function WhiteLabelFooter() {
  return (
    <footer className="border-t border-ink-100 mt-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-ink-400">
        <span>
          Powered by{" "}
          <a href={process.env.NEXT_PUBLIC_APP_URL || "/"} className="hover:text-ink-700">
            Marketplace
          </a>
        </span>
        <nav className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
          <Link href="/terms" className="hover:text-ink-700">Terms</Link>
          <Link href="/privacy" className="hover:text-ink-700">Privacy</Link>
          <Link href="/returns" className="hover:text-ink-700">Returns &amp; Refunds</Link>
        </nav>
      </div>
    </footer>
  );
}
