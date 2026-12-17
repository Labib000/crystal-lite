import type { ReactNode } from "react";
import { Logo } from "./Logo";

export function AuthShell({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-1">
      <aside className="relative hidden w-[44%] flex-col justify-between overflow-hidden bg-navy p-12 text-white lg:flex">
        <Logo variant="light" className="h-12 w-auto self-start" priority />
        <div className="relative z-10 max-w-sm">
          <h2 className="text-3xl font-semibold leading-tight">Monthly check-ins that actually help people grow.</h2>
          <p className="mt-4 text-white/70">
            Scores, feedback and goals for the Crystal team - all in one place.
          </p>
        </div>
        <p className="text-sm text-white/50">Crystal People</p>
        <div className="pointer-events-none absolute -right-24 -bottom-24 h-96 w-96 rounded-full bg-navy-light/40 blur-3xl" />
      </aside>

      <main className="flex flex-1 items-center justify-center bg-white px-6 py-12">
        <div className="w-full max-w-sm">
          <Logo className="mb-10 h-10 w-auto lg:hidden" priority />
          <h1 className="text-2xl font-bold text-navy">{title}</h1>
          {subtitle && <p className="mt-2 text-sm text-gray-600">{subtitle}</p>}
          <div className="mt-8">{children}</div>
        </div>
      </main>
    </div>
  );
}
