import { RequireRole } from "@/components/RequireRole";
import { AppShell } from "@/components/shell/AppShell";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <RequireRole allowPendingPassword>
      <AppShell>{children}</AppShell>
    </RequireRole>
  );
}
