import { AuthShell } from "@/components/AuthShell";
import { ForgotForm } from "./ForgotForm";

export const metadata = { title: "Forgot password · Crystal People" };

export default function ForgotPasswordPage() {
  return (
    <AuthShell title="Forgot your password?" subtitle="Enter your username or email and we'll send you a reset link.">
      <ForgotForm />
    </AuthShell>
  );
}
