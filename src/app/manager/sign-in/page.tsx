import SignInForm from "@/components/SignInForm";

export default function ManagerSignInPage() {
  return <SignInForm callbackUrl="/dashboard/manager" showSignUp={false} accountRole="MANAGER" />;
}
