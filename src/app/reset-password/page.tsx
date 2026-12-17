import { Suspense } from "react";
import { AuthShell } from "@/components/AuthShell";
import { FullPageSpinner } from "@/components/ui/Spinner";
import { ResetForm } from "./ResetForm";

export const metadata = { title: "Reset password · Crystal People" };

export default function ResetPasswordPage() {
  return (
    <AuthShell title="Choose a new password" subtitle="Make it something you haven't used here before.">
      <Suspense fallback={<FullPageSpinner />}>
        <ResetForm />
      </Suspense>
    </AuthShell>
  );
}
