"use client";

import { useCallback } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { currentMonth, isReviewableMonth } from "@/lib/reviews";

// ?month=2026-11-01, falling back to this month for anything out of range
export function useMonthParam() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const asked = params.get("month");
  const month = asked && isReviewableMonth(asked) ? asked : currentMonth();

  const setMonth = useCallback(
    (next: string) => {
      const query = new URLSearchParams(params.toString());
      query.delete("page");
      if (next === currentMonth()) query.delete("month");
      else query.set("month", next);
      const qs = query.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [params, pathname, router],
  );

  return [month, setMonth] as const;
}
