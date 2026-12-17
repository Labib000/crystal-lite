"use client";

import { createContext, useContext } from "react";

// hrefs that should show a "something new here" dot in the sidebar
export const NavDotsContext = createContext<ReadonlySet<string>>(new Set());

export function useNavDot(href: string) {
  return useContext(NavDotsContext).has(href);
}

export function NavDot({ rail }: { rail?: boolean }) {
  return (
    <span
      aria-hidden
      className={`h-2 w-2 shrink-0 rounded-full bg-sky-400 ring-2 ring-navy ${rail ? "absolute top-2 right-2" : "ml-auto"}`}
    />
  );
}
