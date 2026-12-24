import Link from "next/link";

export type DashboardLink = { href: string; label: string };

function NavIcon({ href }: { href: string }) {
  const iconProps = {
    width: 18,
    height: 18,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true
  };

  if (href.endsWith("/orders")) {
    return <svg {...iconProps}><path d="M6 2h12l2 5H4l2-5Z"/><path d="M4 7v13h16V7"/><path d="M9 11h6"/></svg>;
  }
  if (href.endsWith("/users")) {
    return <svg {...iconProps}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>;
  }
  if (href.endsWith("/listings")) {
    return <svg {...iconProps}><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 9h18M9 21V9"/></svg>;
  }
  if (href.endsWith("/categories")) {
    return <svg {...iconProps}><path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/></svg>;
  }
  if (href.endsWith("/reports")) {
    return <svg {...iconProps}><path d="M4 20V10M10 20V4M16 20v-7M22 20V7"/></svg>;
  }
  if (href.endsWith("/verifications")) {
    return <svg {...iconProps}><circle cx="12" cy="12" r="9"/><path d="m8 12 2.5 2.5L16 9"/></svg>;
  }
  if (href.endsWith("/disputes")) {
    return <svg {...iconProps}><path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4Z"/><path d="M12 7v5M12 16h.01"/></svg>;
  }
  if (href.endsWith("/payouts")) {
    return <svg {...iconProps}><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h3"/></svg>;
  }
  if (href.endsWith("/pickup-points")) {
    return <svg {...iconProps}><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></svg>;
  }
  if (href.endsWith("/flash-sales")) {
    return <svg {...iconProps}><path d="M13 2 3 14h9l-1 8 10-12h-9l1-8Z"/></svg>;
  }
  if (href.endsWith("/settings")) {
    return <svg {...iconProps}><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-1.42 1.42-.06-.06a1.7 1.7 0 0 0-1.88-.34 1.7 1.7 0 0 0-1.04 1.56V20h-2v-.48A1.7 1.7 0 0 0 12.36 18a1.7 1.7 0 0 0-1.88.34l-.06.06-1.42-1.42.06-.06A1.7 1.7 0 0 0 9.4 15a1.7 1.7 0 0 0-1.56-1.04H7.36v-2h.48A1.7 1.7 0 0 0 9.4 10.92a1.7 1.7 0 0 0-.34-1.88l-.06-.06L10.42 7.56l.06.06A1.7 1.7 0 0 0 12.36 7.28a1.7 1.7 0 0 0 1.04-1.56V5.24h2v.48A1.7 1.7 0 0 0 16.44 7.28a1.7 1.7 0 0 0 1.88-.34l.06-.06 1.42 1.42-.06.06A1.7 1.7 0 0 0 19.4 10.24a1.7 1.7 0 0 0 1.56 1.04h.48v2h-.48A1.7 1.7 0 0 0 19.4 15Z"/></svg>;
  }
  return <svg {...iconProps}><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>;
}

export default function DashboardShell({
  title,
  links,
  activeHref,
  variant,
  children
}: {
  title: string;
  links: DashboardLink[];
  activeHref: string;
  variant?: "buyer" | "seller";
  children: React.ReactNode;
}) {
  const isAdmin = title === "Admin panel";
  const isManager = title === "Manager dashboard";
  const shellVariant = variant ?? (title === "Seller dashboard" ? "seller" : undefined);
  const shellClass = isAdmin || isManager ? "admin-shell" : shellVariant ? `${shellVariant}-shell` : "";

  return (
    <div className={`grid md:grid-cols-[238px_minmax(0,1fr)] gap-6 ${shellClass}`}>
      <aside className={`${isAdmin || isManager ? "admin-sidebar" : shellVariant ? `${shellVariant}-sidebar` : ""} md:sticky md:top-24 md:self-start`}>
        {(isAdmin || isManager) && (
          <div className="admin-brand">
            <div className="admin-brand-mark">TC</div>
            <div>
              <p className="text-sm font-bold text-ink-900 leading-tight">TrustCart</p>
              <p className="text-[10px] uppercase tracking-[0.18em] text-brass-700">{isManager ? "Manager console" : "Admin console"}</p>
            </div>
          </div>
        )}
        {!isAdmin && !isManager && <p className="label mb-3">{title}</p>}
        <nav className="admin-nav space-y-1">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={isAdmin || isManager
                ? link.href === activeHref ? "admin-sidebar-link-active" : "admin-sidebar-link"
                : shellVariant === "buyer"
                  ? link.href === activeHref ? "buyer-sidebar-link-active" : "buyer-sidebar-link"
                  : shellVariant === "seller"
                    ? link.href === activeHref ? "seller-sidebar-link-active" : "seller-sidebar-link"
                    : link.href === activeHref ? "sidebar-link-active" : "sidebar-link"}
            >
              {(isAdmin || isManager) && <NavIcon href={link.href} />}
              <span>{link.label}</span>
              {(isAdmin || isManager) && link.href === activeHref && <span className="admin-nav-dot" />}
            </Link>
          ))}
        </nav>
        {(isAdmin || isManager) && (
          <div className="admin-sidebar-footer">
            <div className="admin-avatar">A</div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-ink-800 truncate">{isManager ? "Manager" : "Administrator"}</p>
              <p className="text-[10px] text-ink-400">{isManager ? "Operations access" : "Full access"}</p>
            </div>
          </div>
        )}
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
