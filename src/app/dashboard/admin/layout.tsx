import type { Metadata } from "next";

export const metadata: Metadata = {
  title: {
    default: "TrustCart Admin",
    template: "%s | TrustCart Admin"
  }
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return children;
}
