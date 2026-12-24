import ContactForm from "@/components/ContactForm";

export const metadata = { title: "Contact | Marketplace" };

export default function ContactPage() {
  return (
    <div className="max-w-md mx-auto">
      <h1 className="font-display text-2xl text-ink-900 mb-2">Contact support</h1>
      <p className="text-sm text-ink-500 mb-6">
        For order or account issues, it's usually faster to use the dispute button on the
        order itself. For everything else, reach us here.
      </p>
      <ContactForm />
    </div>
  );
}
