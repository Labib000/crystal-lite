"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { faBuilding, faCalendar, faCircleExclamation, faFilterCircleXmark, faMagnifyingGlass, faSeedling } from "@fortawesome/free-solid-svg-icons";
import { GoalRecord } from "./GoalRecord";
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
import { GOAL_META, type Goal, type GoalStatus } from "@/lib/goals";
import { currentMonth, monthLabel } from "@/lib/reviews";

type TeamGoal = Goal & { employee_id: string; name: string; department: string; employee_status: "active" | "archived" };
const STATUSES: ("all" | GoalStatus)[] = ["all", "open", "met", "partly", "missed"];

export function TeamGoals() {
  const [goals, setGoals] = useState<TeamGoal[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<"all" | GoalStatus>("all");
  const [department, setDepartment] = useState("");
  const [month, setMonth] = useState("");

  useEffect(() => {
    api<{ goals: TeamGoal[] }>("/api/goals")
      .then((res) => setGoals(res.goals))
      .catch((err: Error) => setError(err.message));
  }, []);

  const departments = useMemo(() => [...new Set(goals?.map((g) => g.department) ?? [])].sort(), [goals]);
  const months = useMemo(() => [...new Set(goals?.map((g) => g.target_month) ?? [])].sort().reverse(), [goals]);
  const filtered = useMemo(() => {
    if (!goals) return null;
    const q = query.trim().toLowerCase();
    return goals.filter(
      (g) =>
        (status === "all" || g.status === status) &&
        (!department || g.department === department) &&
        (!month || g.target_month === month) &&
        (!q || g.name.toLowerCase().includes(q) || g.text.toLowerCase().includes(q)),
    );
  }, [goals, query, status, department, month]);

  const paging = usePage(filtered?.length ?? 0);
  const listTop = useRef<HTMLDivElement>(null);
  const reset = () => paging.page !== 1 && paging.setPage(1);
  const count = (s: GoalStatus) => goals?.filter((g) => g.status === s).length ?? 0;
  const openNow = goals?.filter((g) => g.status === "open" && g.target_month === currentMonth()).length ?? 0;

  // group just this page by month, keeping the newest-first order
  const groups = useMemo(() => {
    const rows = filtered ? paging.slice(filtered) : [];
    return [...new Set(rows.map((g) => g.target_month))].map((m) => ({ month: m, rows: rows.filter((g) => g.target_month === m) }));
  }, [filtered, paging]);

  return (
    <>
      <PageHeader title="Goals" description="What each person agreed to work on in their review, and how it went. New goals are set during reviews." />

      {error ? (
        <EmptyState icon={faCircleExclamation} title="Couldn't load goals">
          {error}
        </EmptyState>
      ) : !goals ? (
        <div className="space-y-3">
          <Skeleton className="h-24 rounded-2xl" />
          <Skeleton className="h-72 rounded-2xl" />
        </div>
      ) : !goals.length ? (
        <EmptyState icon={faSeedling} title="No goals yet">
          Goals are set during monthly reviews.
        </EmptyState>
      ) : (
        <>
          <section className="mb-5 grid gap-5 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-200 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center sm:p-6">
            <div className="flex items-center gap-3 sm:border-r sm:border-gray-100 sm:pr-6">
              <span className="text-3xl font-bold text-navy tabular-nums">{openNow}</span>
              <span className="text-sm leading-tight text-gray-500">
                open for
                <br />
                {monthLabel(currentMonth())}
              </span>
            </div>
            <GoalRecord met={count("met")} partly={count("partly")} missed={count("missed")} />
          </section>

          <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="flex flex-wrap gap-2">
              {STATUSES.map((s) => {
                const n = s === "all" ? goals.length : count(s);
                return (
                  <button
                    key={s}
                    type="button"
                    aria-pressed={status === s}
                    onClick={() => {
                      setStatus(s);
                      reset();
                    }}
                    className={`inline-flex h-9 items-center gap-2 rounded-full px-3.5 text-sm font-medium transition ${
                      status === s ? "bg-navy text-white shadow-sm" : "bg-white text-gray-700 ring-1 ring-gray-200 hover:bg-gray-50"
                    }`}
                  >
                    {s === "all" ? "All" : GOAL_META[s].label}
                    <span className={status === s ? "text-white/70" : "text-gray-400"}>{n}</span>
                  </button>
                );
              })}
            </div>
            <div className="grid gap-3 sm:grid-cols-3 lg:ml-auto lg:w-[38rem]">
              <div className="relative">
                <Icon icon={faMagnifyingGlass} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-gray-400" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    reset();
                  }}
                  placeholder="Search goals"
                  aria-label="Search goals"
                  className={`${inputClass} pl-9`}
                />
              </div>
              <Dropdown
                ariaLabel="Department"
                icon={faBuilding}
                value={department}
                onChange={(v) => {
                  setDepartment(v);
                  reset();
                }}
                options={[{ value: "", label: "All departments" }, ...departments.map((d) => ({ value: d, label: d }))]}
              />
              <Dropdown
                ariaLabel="Month"
                icon={faCalendar}
                value={month}
                onChange={(v) => {
                  setMonth(v);
                  reset();
                }}
                options={[{ value: "", label: "All months" }, ...months.map((m) => ({ value: m, label: monthLabel(m) }))]}
              />
            </div>
          </div>

          <div ref={listTop} className="scroll-mt-24" />
          {!filtered?.length ? (
            <EmptyState icon={faFilterCircleXmark} title="No goals match those filters" />
          ) : (
            <div className="space-y-4">
              {groups.map(({ month: m, rows }) => (
                <section key={m} className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-gray-200">
                  <h2 className="border-b border-gray-100 bg-gray-50/70 px-5 py-2.5 text-xs font-semibold tracking-wide text-gray-500 uppercase">
                    For {monthLabel(m)}
                  </h2>
                  <ul className="divide-y divide-gray-100">
                    {rows.map((g) => {
                      const meta = GOAL_META[g.status];
                      return (
                        <li key={g.id} className="flex flex-col gap-3 px-5 py-3.5 sm:flex-row sm:items-center">
                          <div className="flex min-w-0 items-center gap-3 sm:w-56 sm:shrink-0">
                            <Avatar id={g.employee_id} name={g.name} />
                            <div className="min-w-0">
                              <Link href={`/manager/team/${g.employee_id}`} className="block truncate text-sm font-medium text-gray-900 hover:underline hover:underline-offset-4">
                                {g.name}
                              </Link>
                              <p className="truncate text-xs text-gray-500">
                                {g.department}
                                {g.employee_status === "archived" && " · archived"}
                              </p>
                            </div>
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm text-gray-800">{g.text}</p>
                            {g.measure && <p className="mt-0.5 text-xs text-gray-500">Done when: {g.measure}</p>}
                          </div>
                          <span className="shrink-0">
                            <Badge tone={meta.tone} icon={meta.icon}>
                              {meta.label}
                            </Badge>
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
            </div>
          )}

          {filtered && filtered.length > 0 && (
            <Pagination
              page={paging.page}
              pageCount={paging.pageCount}
              total={filtered.length}
              pageSize={paging.pageSize}
              noun={["goal", "goals"]}
              onChange={(p) => {
                paging.setPage(p);
                listTop.current?.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
            />
          )}
        </>
      )}
    </>
  );
}
