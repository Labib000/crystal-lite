"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { useSession } from "@/components/RequireRole";
import { ToastProvider } from "@/components/ui/Toast";
import { findActive, navFor } from "./nav";
import { Header } from "./Header";
import { Sidebar } from "./Sidebar";
import { useIsDesktop } from "./useIsDesktop";

const RAIL_KEY = "cpl_sidebar";

export function AppShell({ children }: { children: ReactNode }) {
  const { user } = useSession();
  const pathname = usePathname();
  const isDesktop = useIsDesktop();
  const nav = navFor(user.role);

  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(RAIL_KEY) === "rail");
  const rail = collapsed && isDesktop;

  function setRail(next: boolean) {
    setCollapsed(next);
    localStorage.setItem(RAIL_KEY, next ? "rail" : "full");
  }

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMobileOpen(false);
    document.addEventListener("keydown", onKey);
    // stop the page behind the drawer from scrolling
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [mobileOpen]);

  return (
    <ToastProvider>
      <div className="flex min-h-screen flex-1">
        <Sidebar
          nav={nav}
          pathname={pathname}
          rail={rail}
          mobileOpen={mobileOpen && !isDesktop}
          isDesktop={isDesktop}
          onClose={() => setMobileOpen(false)}
          onExpandRail={() => setRail(false)}
        />

        <div
          className={`flex min-w-0 flex-1 flex-col transition-[padding] duration-300 ease-out motion-reduce:transition-none ${
            rail ? "lg:pl-[76px]" : "lg:pl-[272px]"
          }`}
        >
          <Header
            active={findActive(nav, pathname)}
            rail={rail}
            onOpenMenu={() => setMobileOpen(true)}
            onToggleRail={() => setRail(!collapsed)}
          />
          <main key={pathname} className="mx-auto w-full max-w-7xl flex-1 animate-fade-up px-4 py-6 motion-reduce:animate-none sm:px-6 lg:px-8 lg:py-8">
            {children}
          </main>
        </div>
      </div>
    </ToastProvider>
  );
}
