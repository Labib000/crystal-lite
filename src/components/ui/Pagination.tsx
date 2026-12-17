"use client";

import { faChevronLeft, faChevronRight } from "@fortawesome/free-solid-svg-icons";
import { Icon } from "./Icon";

type Props = {
  page: number;
  pageCount: number;
  total: number;
  pageSize: number;
  onChange: (page: number) => void;
  noun?: [string, string];
};

// 1 … 4 5 6 … 12
function pageList(page: number, count: number): (number | "gap")[] {
  if (count <= 7) return Array.from({ length: count }, (_, i) => i + 1);
  const pages = new Set([1, count, page - 1, page, page + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= count).sort((a, b) => a - b);
  const out: (number | "gap")[] = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push("gap");
    out.push(p);
  });
  return out;
}

const arrow =
  "flex h-10 min-w-10 items-center justify-center gap-2 rounded-lg px-3 text-sm font-medium text-gray-700 ring-1 ring-gray-200 bg-white transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-white";

export function Pagination({ page, pageCount, total, pageSize, onChange, noun = ["person", "people"] }: Props) {
  if (pageCount <= 1) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);

  return (
    <nav aria-label="Pagination" className="mt-5 flex flex-col items-center gap-3 sm:flex-row sm:justify-between">
      <p className="text-sm text-gray-500">
        Showing <span className="font-medium text-gray-900">{from}</span>–<span className="font-medium text-gray-900">{to}</span> of{" "}
        <span className="font-medium text-gray-900">{total}</span> {total === 1 ? noun[0] : noun[1]}
      </p>
      <div className="flex items-center gap-1.5">
        <button type="button" className={arrow} onClick={() => onChange(page - 1)} disabled={page <= 1} aria-label="Previous page">
          <Icon icon={faChevronLeft} className="text-xs" />
          <span className="hidden sm:inline">Prev</span>
        </button>

        {/* phones: just "Page 2 of 3" */}
        <span className="px-3 text-sm text-gray-600 sm:hidden">
          Page {page} of {pageCount}
        </span>
        <span className="hidden items-center gap-1.5 sm:flex">
          {pageList(page, pageCount).map((p, i) =>
            p === "gap" ? (
              <span key={`gap${i}`} className="px-1 text-gray-400">
                …
              </span>
            ) : (
              <button
                key={p}
                type="button"
                onClick={() => onChange(p)}
                aria-label={`Page ${p}`}
                aria-current={p === page ? "page" : undefined}
                className={`h-10 min-w-10 rounded-lg px-3 text-sm font-medium transition ${
                  p === page ? "bg-navy text-white shadow-sm" : "bg-white text-gray-700 ring-1 ring-gray-200 hover:bg-gray-50"
                }`}
              >
                {p}
              </button>
            ),
          )}
        </span>

        <button type="button" className={arrow} onClick={() => onChange(page + 1)} disabled={page >= pageCount} aria-label="Next page">
          <span className="hidden sm:inline">Next</span>
          <Icon icon={faChevronRight} className="text-xs" />
        </button>
      </div>
    </nav>
  );
}
