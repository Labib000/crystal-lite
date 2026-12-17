"use client";

import Link from "next/link";
import { Suspense, use, useState } from "react";
import { browser } from "react-dom";
import { getSession, homeFor } from "@/lib/session";

const style =
  "mt-8 inline-block rounded-lg bg-navy px-6 py-3 font-medium text-white hover:bg-navy-light";

export function HomeLink() {
  return (
    <Suspense fallback={<Link href="/login" className={style}>Sign in</Link>}>
      <SessionAwareLink />
    </Suspense>
  );
}

function SessionAwareLink() {
  use(browser("checks for an existing session"));
  const [session] = useState(getSession);

  return session ? (
    <Link href={homeFor(session.role)} className={style}>Go to dashboard</Link>
  ) : (
    <Link href="/login" className={style}>Sign in</Link>
  );
}
