"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { faBuilding, faCircleExclamation, faClipboardCheck, faFilterCircleXmark, faMagnifyingGlass, faPen, faStar } from "@fortawesome/free-solid-svg-icons";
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
import { currentMonth, monthLabel, type MonthEntry } from "@/lib/reviews";
import { MonthSwitcher } from "./MonthSwitcher";
import { ScoreChips } from "./ScoreChips";
import { useMonthParam } from "./useMonthParam";

type Data = { month: string; entries: MonthEntry[]; reviewed: number; total: number };
type Status = "auto" | "pending" | "reviewed" | "all";

export function MonthReviews() {
  const [month, setMonth] = useMonthParam();
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>("auto");
  const [query, setQuery] = useState("");
  const [department, setDepartment] = useState("");
  const [seenMonth, setSeenMonth] = useState(month);

  // however the month changed (arrows, sidebar, back button), start again from the default tab
  if (seenMonth !== month) {
    setSeenMonth(month);
    setStatus("auto");
  }

  useEffect(() => {
    let live = true;
    api<Data>(`/api/reviews?month=${month}`)
      .then((res) => {
        if (!live) return;
        setData(res);
        setError(null);
      })
      .catch((err: Error) => live && setError(err.message));
    return () => {
      live = false;
    };
  }, [month]);

  const loaded = data?.month === month ? data : null;
  const pending = loaded ? loaded.total - loaded.reviewed : 0;
  // start on Pending while there's work left, otherwise show everyone. Nothing is picked until the data is in.
  const shown: Exclude<Status, "auto"> | null = !loaded ? null : status === "auto" ? (pending > 0 ? "pending" : "all") : status;

  const departments = useMemo(() => [...new Set(loaded?.entries.map((e) => e.employee.department) ?? [])].sort(), [loaded]);
  const filtered = useMemo(() => {
    if (!loaded) return null;
    const q = query.trim().toLowerCase();
    return loaded.entries.filter(
      (e) =>
        (shown === "all" || (shown === "pending" ? !e.review : !!e.review)) &&
        (!q || e.employee.name.toLowerCase().includes(q) || e.employee.username.includes(q)) &&
        (!department || e.employee.department === department),
    );
  }, [loaded, shown, query, department]);

  const paging = usePage(filtered?.length ?? 0);
  const listTop = useRef<HTMLDivElement>(null);
  const resetPage = () => paging.page !== 1 && paging.setPage(1);

  const percent = loaded && loaded.total ? Math.round((loaded.reviewed / loaded.total) * 100) : 0;
  const isCurrent = month === currentMonth();

  return (
    <>
      <PageHeader
        title={isCurrent ? "This month's reviews" : `Reviews for ${monthLabel(month)}`}
        description="Score each person from 1 to 5 on output quality, attendance and teamwork, and leave a short comment."
        actions={
          <MonthSwitcher month={month} onChange={setMonth} />
        }
      />

      {!isCurrent && (
        <div className="mb-4 flex animate-fade-in flex-wrap items-center gap-x-3 gap-y-1 rounded-xl bg-sky-50 px-4 py-2.5 text-sm text-sky-900 ring-1 ring-sky-200">
          <span>
            You&apos;re looking at <strong className="font-semibold">{monthLabel(month)}</strong>, not this month.
          </span>
          <button type="button" onClick={() => setMonth(currentMonth())} className="font-semibold text-navy-light underline-offset-4 hover:underline">
            Back to {monthLabel(currentMonth())} →
          </button>
        </div>
      )}

      <section className="mb-5 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-200">
        {loaded ? (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="flex-1">
              <p className="text-sm text-gray-500">{monthLabel(month)}</p>
              <p className="mt-0.5 text-2xl font-bold text-navy">
                {loaded.reviewed} <span className="text-base font-medium text-gray-500">of {loaded.total} reviewed</span>
              </p>
              <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-gray-100" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-label="Reviews done">
                <div
                  className={`h-full rounded-full transition-[width] duration-700 ease-out motion-reduce:transition-none ${percent === 100 ? "bg-green-500" : "bg-gradient-to-r from-navy-light to-sky-500"}`}
                  style={{ width: `${percent}%` }}
                />
              </div>
            </div>
            <div className="flex gap-3 sm:gap-4">
              <Stat value={pending} label="left to do" tone={pending ? "text-amber-600" : "text-gray-400"} />
              <Stat value={`${percent}%`} label="done" tone={percent === 100 ? "text-green-600" : "text-navy"} />
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-7 w-48" />
            <Skeleton className="h-2.5 w-full rounded-full" />
          </div>
        )}
      </section>

      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="flex gap-2">
          {(["pending", "reviewed", "all"] as const).map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={shown === s}
              onClick={() => {
                setStatus(s);
                resetPage();
              }}
              className={`inline-flex h-9 items-center gap-2 rounded-full px-3.5 text-sm font-medium capitalize transition ${
                shown === s ? "bg-navy text-white shadow-sm" : "bg-white text-gray-700 ring-1 ring-gray-200 hover:bg-gray-50"
              }`}
            >
              {s}
              {loaded && (
                <span className={shown === s ? "text-white/70" : "text-gray-400"}>
                  {s === "pending" ? pending : s === "reviewed" ? loaded.reviewed : loaded.total}
                </span>
              )}
            </button>
          ))}
        </div>
        <div className="flex flex-col gap-3 sm:flex-row lg:ml-auto">
          <div className="relative sm:w-64">
            <Icon icon={faMagnifyingGlass} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-gray-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                resetPage();
              }}
              placeholder="Search people"
              aria-label="Search people"
              className={`${inputClass} pl-9`}
            />
          </div>
          <Dropdown
            ariaLabel="Department"
            value={department}
            onChange={(v) => {
              setDepartment(v);
              resetPage();
            }}
            icon={faBuilding}
            className="sm:w-52"
            options={[
              { value: "", label: "All departments" },
              ...departments.map((d) => ({ value: d, label: d, hint: String(loaded?.entries.filter((e) => e.employee.department === d).length ?? "") })),
            ]}
          />
        </div>
      </div>

      <div ref={listTop} className="scroll-mt-24" />
      {error ? (
        <EmptyState icon={faCircleExclamation} title="Couldn't load reviews">
          {error}
        </EmptyState>
      ) : !filtered ? (
        <div className="space-y-3 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-200">
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="flex items-center gap-3">
              <Skeleton className="h-10 w-10 rounded-full" />
              <Skeleton className="h-4 w-48" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        query || department ? (
          <EmptyState icon={faFilterCircleXmark} title="Nobody matches those filters" />
        ) : shown === "pending" ? (
          loaded && loaded.total > 0 ? (
            <EmptyState icon={faStar} title={`Everyone's reviewed for ${monthLabel(month)} 🎉`}>
              Nice work. You can still open any review to tweak it.
            </EmptyState>
          ) : (
            <EmptyState icon={faClipboardCheck} title="No employees to review">
              Add people from Team → Employees first.
            </EmptyState>
          )
        ) : (
          <EmptyState icon={faClipboardCheck} title={`No reviews yet for ${monthLabel(month)}`}>
            Switch to Pending to start.
          </EmptyState>
        )
      ) : (
        <ul className="divide-y divide-gray-100 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-gray-200">
          {paging.slice(filtered).map(({ employee: e, review }) => (
            <li key={e.id} className="flex flex-col gap-3 px-4 py-3.5 transition-colors hover:bg-gray-50/80 sm:flex-row sm:items-center sm:px-5">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <Avatar id={e.id} name={e.name} />
                <div className="min-w-0">
                  <p className="truncate font-medium text-gray-900">{e.name}</p>
                  <p className="truncate text-xs text-gray-500">{e.department}</p>
                </div>
              </div>
              <div className="flex items-center justify-between gap-4 sm:justify-end">
                {review ? <ScoreChips scores={review} /> : <Badge tone="amber">Pending</Badge>}
                <Link
                  href={`/manager/reviews/${e.id}${isCurrent ? "" : `?month=${month}`}`}
                  className={`inline-flex h-10 shrink-0 items-center gap-2 rounded-lg px-4 text-sm font-semibold transition ${
                    review ? "bg-white text-navy ring-1 ring-gray-300 hover:bg-gray-50" : "bg-navy text-white shadow-sm hover:bg-navy-light"
                  }`}
                >
                  <Icon icon={review ? faPen : faClipboardCheck} className="text-xs" />
                  {review ? "Edit" : "Review"}
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}

      {filtered && filtered.length > 0 && (
        <Pagination
          page={paging.page}
          pageCount={paging.pageCount}
          total={filtered.length}
          pageSize={paging.pageSize}
          onChange={(p) => {
            paging.setPage(p);
            listTop.current?.scrollIntoView({ behavior: "smooth", block: "start" });
          }}
        />
      )}
    </>
  );
}

function Stat({ value, label, tone }: { value: number | string; label: string; tone: string }) {
  return (
    <div className="flex-1 rounded-xl bg-gray-50 px-4 py-2.5 text-center sm:flex-none">
      <p className={`text-xl font-bold tabular-nums ${tone}`}>{value}</p>
      <p className="text-xs text-gray-500">{label}</p>
    </div>
  );
}
