import SignInForm from "@/components/SignInForm";

export default function SellerSignInPage() {
  return <SignInForm callbackUrl="/dashboard" accountRole="SELLER" />;
}
