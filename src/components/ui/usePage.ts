"use client";

import { useCallback } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

export const PAGE_SIZE = 10;

// The page lives in the URL (?page=2), so going back from a profile lands on the same page.
export function usePage(total: number, pageSize = PAGE_SIZE) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const asked = Number.parseInt(params.get("page") ?? "1", 10);
  // clamp, e.g. after deleting the only person on the last page
  const page = Number.isFinite(asked) ? Math.min(Math.max(asked, 1), pageCount) : 1;

  const setPage = useCallback(
    (next: number) => {
      const query = new URLSearchParams(params.toString());
      if (next <= 1) query.delete("page");
      else query.set("page", String(next));
      const qs = query.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [params, pathname, router],
  );

  const slice = useCallback(<T,>(list: T[]) => list.slice((page - 1) * pageSize, page * pageSize), [page, pageSize]);

  return { page, pageCount, pageSize, setPage, slice };
}
