import { ChangePasswordForm } from "./ChangePasswordForm";

export const metadata = { title: "Change password · Crystal People" };

export default function ChangePasswordPage() {
  return (
    <div className="mx-auto max-w-lg">
      <ChangePasswordForm />
    </div>
  );
}
