import BuyerProfileShell from "@/components/BuyerProfileShell";

export default function MessagesLayout({ children }: { children: React.ReactNode }) {
  return <BuyerProfileShell activeHref="/dashboard/messages">{children}</BuyerProfileShell>;
}
