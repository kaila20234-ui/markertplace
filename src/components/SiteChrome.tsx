"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import type { ReactNode } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import WhiteLabelHeader from "@/components/WhiteLabelHeader";
import WhiteLabelFooter from "@/components/WhiteLabelFooter";
import ManagerAccountControls from "@/components/ManagerAccountControls";

export default function SiteChrome({
  children,
  whiteLabelSeller
}: {
  children: ReactNode;
  whiteLabelSeller: { name: string } | null;
}) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const managerRoute = pathname === "/dashboard/manager" || pathname.startsWith("/dashboard/manager/");
  const isManager = managerRoute || (session?.user as any)?.role === "MANAGER";
  const isAdmin = !isManager && (pathname === "/admin" || pathname.startsWith("/admin/") || pathname.startsWith("/dashboard/admin"));

  if (isAdmin || isManager) {
    return (
      <>
        <header className="manager-topbar">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between">
            <Link href={isManager ? "/dashboard/manager" : "/dashboard/admin"} className="manager-mobile-brand">
              <span>TC</span>
              <strong>TrustCart</strong>
            </Link>
            <div className="manager-top-actions">
              <div className="manager-header-links">
                <Link href="/" className="manager-marketplace-link">View marketplace</Link>
                <button type="button" className="manager-notification" aria-label="Notifications">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></svg>
                  <span />
                </button>
              </div>
              {isManager && <ManagerAccountControls />}
            </div>
          </div>
        </header>
        <main className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8 flex-1 w-full">{children}</main>
      </>
    );
  }

  return (
    <>
      {whiteLabelSeller ? <WhiteLabelHeader sellerName={whiteLabelSeller.name} /> : <Header />}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex-1 w-full">{children}</main>
      {whiteLabelSeller ? <WhiteLabelFooter /> : <Footer />}
    </>
  );
}
