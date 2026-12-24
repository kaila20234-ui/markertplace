import type { Metadata } from "next";
import { Fraunces, Manrope } from "next/font/google";
import "./globals.css";
import SiteChrome from "@/components/SiteChrome";
import AuthSessionProvider from "@/components/AuthSessionProvider";
import { CartProvider } from "@/lib/cart-context";
import { CurrencyProvider } from "@/lib/currency-context";
import { getCurrencyCode } from "@/lib/currency";
import { getWhiteLabelSeller } from "@/lib/white-label";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-display",
  weight: ["500", "600"],
  style: ["normal", "italic"]
});

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-body",
  weight: ["400", "500", "600", "700"]
});

export const metadata: Metadata = {
  title: "Marketplace — buy and sell anything, from anyone",
  description: "A trusted marketplace for individuals and companies to list and sell products, with secure escrow payments.",
  manifest: "/manifest.json"
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [currencyCode, whiteLabelSeller] = await Promise.all([getCurrencyCode(), getWhiteLabelSeller()]);

  return (
    <html lang="en" className={`${fraunces.variable} ${manrope.variable}`}>
      <body className="font-body bg-canvas text-ink-900 flex flex-col min-h-screen">
        <AuthSessionProvider>
          <CurrencyProvider currencyCode={currencyCode}>
            <CartProvider>
              <SiteChrome whiteLabelSeller={whiteLabelSeller}>{children}</SiteChrome>
            </CartProvider>
          </CurrencyProvider>
        </AuthSessionProvider>
      </body>
    </html>
  );
}
