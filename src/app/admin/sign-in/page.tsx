import SignInForm from "@/components/SignInForm";

export default function AdminSignInPage() {
  return <SignInForm callbackUrl="/dashboard/admin" showSignUp={false} isAdmin />;
}
