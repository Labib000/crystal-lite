import { RequireRole } from "@/components/RequireRole";
import { MyProgressProvider } from "@/components/me/MyProgress";
import { AppShell } from "@/components/shell/AppShell";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <RequireRole role="employee">
      <MyProgressProvider>
        <AppShell>{children}</AppShell>
      </MyProgressProvider>
    </RequireRole>
  );
}
