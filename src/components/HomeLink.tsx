"use client";

import Link from "next/link";
import { Suspense, use, useState } from "react";
import { browser } from "react-dom";
import { getSession, homeFor } from "@/lib/session";

const looks = {
  // big white button on the navy hero
  hero: "inline-flex w-full items-center justify-center rounded-xl bg-white px-6 py-3.5 text-sm font-semibold text-navy shadow-lg shadow-black/10 transition hover:bg-sky-50 sm:w-auto",
  // small one in the top bar
  bar: "inline-flex items-center rounded-lg px-3.5 py-2 text-sm font-semibold text-white ring-1 ring-white/25 transition hover:bg-white/10",
};

export function HomeLink({ look = "hero" }: { look?: keyof typeof looks }) {
  const className = looks[look];
  return (
    <Suspense fallback={<Link href="/login" className={className}>Sign in</Link>}>
      <SessionAwareLink className={className} />
    </Suspense>
  );
}

function SessionAwareLink({ className }: { className: string }) {
  use(browser("checks for an existing session"));
  const [session] = useState(getSession);

  return session ? (
    <Link href={homeFor(session.role)} className={className}>Go to dashboard</Link>
  ) : (
    <Link href="/login" className={className}>Sign in</Link>
  );
}
