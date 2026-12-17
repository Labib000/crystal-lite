import { Suspense } from "react";
import { AuthShell } from "@/components/AuthShell";
import { FullPageSpinner } from "@/components/ui/Spinner";
import { LoginForm } from "./LoginForm";

export const metadata = { title: "Sign in · Crystal People" };

export default function LoginPage() {
  return (
    <AuthShell title="Welcome back" subtitle="Sign in with your username or work email.">
      <Suspense fallback={<FullPageSpinner />}>
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}
