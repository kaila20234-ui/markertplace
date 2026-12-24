import Link from "next/link";

export default function Footer() {
  return (
    <footer className="border-t border-ink-100 mt-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-ink-400">
        <span>&copy; {new Date().getFullYear()} Marketplace</span>
        <nav className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
          <Link href="/about" className="hover:text-ink-700">About</Link>
          <Link href="/pricing" className="hover:text-ink-700">Pricing</Link>
          <Link href="/terms" className="hover:text-ink-700">Terms</Link>
          <Link href="/privacy" className="hover:text-ink-700">Privacy</Link>
          <Link href="/returns" className="hover:text-ink-700">Returns & Refunds</Link>
          <Link href="/contact" className="hover:text-ink-700">Contact</Link>
        </nav>
      </div>
    </footer>
  );
}
