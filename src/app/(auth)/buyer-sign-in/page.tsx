import SignInForm from "@/components/SignInForm";

export default function BuyerSignInPage() {
  return <SignInForm callbackUrl="/dashboard" accountRole="BUYER" />;
}
