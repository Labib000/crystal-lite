"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { faBuilding, faCalendar, faCircleExclamation, faClockRotateLeft, faFilterCircleXmark, faMagnifyingGlass, faPen } from "@fortawesome/free-solid-svg-icons";
import { Avatar } from "@/components/team/bits";
import { Badge } from "@/components/ui/Badge";
import { Dropdown } from "@/components/ui/Dropdown";
import { EmptyState } from "@/components/ui/EmptyState";
import { inputClass } from "@/components/ui/Field";
import { Icon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";
import { Pagination } from "@/components/ui/Pagination";
import { Skeleton } from "@/components/ui/Skeleton";
import { usePage } from "@/components/ui/usePage";
import { api } from "@/lib/api";
import { average, currentMonth, isReviewableMonth, monthLabel, type ReviewRow } from "@/lib/reviews";
import { ScoreChips } from "./ScoreChips";

export function ReviewHistory() {
  const [reviews, setReviews] = useState<ReviewRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [department, setDepartment] = useState("");
  const [month, setMonth] = useState("");
  const [lowOnly, setLowOnly] = useState(false);
  const [open, setOpen] = useState<Set<string>>(new Set());

  useEffect(() => {
    api<{ reviews: ReviewRow[] }>("/api/reviews/history")
      .then((res) => setReviews(res.reviews))
      .catch((err: Error) => setError(err.message));
  }, []);

  const departments = useMemo(() => [...new Set(reviews?.map((r) => r.department) ?? [])].sort(), [reviews]);
  const months = useMemo(() => [...new Set(reviews?.map((r) => r.month) ?? [])].sort().reverse(), [reviews]);

  const filtered = useMemo(() => {
    if (!reviews) return null;
    const q = query.trim().toLowerCase();
    return reviews.filter(
      (r) =>
        (!q || r.employee_name.toLowerCase().includes(q) || r.comment.toLowerCase().includes(q)) &&
        (!department || r.department === department) &&
        (!month || r.month === month) &&
        (!lowOnly || average(r) < 3),
    );
  }, [reviews, query, department, month, lowOnly]);

  const paging = usePage(filtered?.length ?? 0);
  const listTop = useRef<HTMLDivElement>(null);
  const reset = () => paging.page !== 1 && paging.setPage(1);
  const filtersOn = !!(query || department || month || lowOnly);

  function toggle(id: string) {
    setOpen((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <>
      <PageHeader title="Review history" description="Every review written so far. Search by person or by what was said." />

      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_12rem_12rem_auto]">
        <div className="relative sm:col-span-2 lg:col-span-1">
          <Icon icon={faMagnifyingGlass} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-gray-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              reset();
            }}
            placeholder="Search names or comments"
            aria-label="Search reviews"
            className={`${inputClass} pl-9`}
          />
        </div>
        <Dropdown
          ariaLabel="Month"
          value={month}
          onChange={(v) => {
            setMonth(v);
            reset();
          }}
          icon={faCalendar}
          options={[
            { value: "", label: "All months" },
            ...months.map((m) => ({ value: m, label: monthLabel(m), hint: String(reviews?.filter((r) => r.month === m).length ?? "") })),
          ]}
        />
        <Dropdown
          ariaLabel="Department"
          value={department}
          onChange={(v) => {
            setDepartment(v);
            reset();
          }}
          icon={faBuilding}
          options={[{ value: "", label: "All departments" }, ...departments.map((d) => ({ value: d, label: d }))]}
        />
        <button
          type="button"
          aria-pressed={lowOnly}
          onClick={() => {
            setLowOnly((v) => !v);
            reset();
          }}
          className={`h-[42px] rounded-lg px-4 text-sm font-medium whitespace-nowrap transition sm:col-span-2 lg:col-span-1 ${
            lowOnly ? "bg-red-600 text-white shadow-sm" : "bg-white text-gray-700 ring-1 ring-gray-300 hover:bg-gray-50"
          }`}
        >
          Average below 3
        </button>
      </div>

      <div ref={listTop} className="scroll-mt-24" />
      {error ? (
        <EmptyState icon={faCircleExclamation} title="Couldn't load the history">
          {error}
        </EmptyState>
      ) : !filtered ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-24 rounded-2xl" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        filtersOn ? (
          <EmptyState icon={faFilterCircleXmark} title="No reviews match those filters" />
        ) : (
          <EmptyState icon={faClockRotateLeft} title="No reviews yet">
            Reviews you write will show up here.
          </EmptyState>
        )
      ) : (
        <ul className="space-y-3">
          {paging.slice(filtered).map((r) => {
            const expanded = open.has(r.id);
            const editable = r.employee_status === "active" && isReviewableMonth(r.month);
            return (
              <li key={r.id} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-gray-200 sm:p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <Avatar id={r.employee_id} name={r.employee_name} />
                    <div className="min-w-0">
                      <p className="flex items-center gap-2">
                        <Link href={`/manager/team/${r.employee_id}`} className="truncate font-medium text-gray-900 hover:underline hover:underline-offset-4">
                          {r.employee_name}
                        </Link>
                        {r.employee_status === "archived" && <Badge>Archived</Badge>}
                      </p>
                      <p className="truncate text-xs text-gray-500">
                        {monthLabel(r.month)} · {r.department}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <ScoreChips scores={r} />
                    {editable && (
                      <Link
                        href={`/manager/reviews/${r.employee_id}${r.month === currentMonth() ? "" : `?month=${r.month}`}`}
                        aria-label={`Edit ${r.employee_name}'s ${monthLabel(r.month)} review`}
                        className="flex h-10 w-10 items-center justify-center rounded-lg text-gray-400 transition hover:bg-gray-100 hover:text-navy"
                      >
                        <Icon icon={faPen} className="text-sm" />
                      </Link>
                    )}
                  </div>
                </div>
                <button type="button" onClick={() => toggle(r.id)} className="mt-3 block w-full text-left" aria-expanded={expanded}>
                  <p className={`text-sm text-gray-600 ${expanded ? "" : "line-clamp-2"}`}>{r.comment}</p>
                  {r.comment.length > 140 && (
                    <span className="mt-1 inline-block text-xs font-medium text-navy-light">{expanded ? "Show less" : "Show more"}</span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {filtered && filtered.length > 0 && (
        <Pagination
          page={paging.page}
          pageCount={paging.pageCount}
          total={filtered.length}
          pageSize={paging.pageSize}
          noun={["review", "reviews"]}
          onChange={(p) => {
            paging.setPage(p);
            listTop.current?.scrollIntoView({ behavior: "smooth", block: "start" });
          }}
        />
      )}
    </>
  );
}
