"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import {
  faArrowRight,
  faBullseye,
  faCircleCheck,
  faCircleExclamation,
  faFlag,
  faHandsClapping,
  faSeedling,
  faTriangleExclamation,
} from "@fortawesome/free-solid-svg-icons";
import { useSession } from "@/components/RequireRole";
import { ScoreChart } from "@/components/reviews/ScoreChart";
import { scoreTone } from "@/components/reviews/ScoreChips";
import { Avatar } from "@/components/team/bits";
import { FLAG_META } from "@/components/team/flags";
import { Badge, type badgeTones } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, Change } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Icon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";
import { Skeleton } from "@/components/ui/Skeleton";
import { api } from "@/lib/api";
import type { Overview, Reason } from "@/lib/overview";
import { monthLabel } from "@/lib/reviews";
import { FLAG_TYPES } from "@/lib/team";
import { GoalRecord } from "@/components/goals/GoalRecord";
import { DepartmentChart } from "./DepartmentChart";

function greeting() {
  const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "numeric", hourCycle: "h23" }).format(new Date()));
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
}

const REASON_TONE: Record<Reason["kind"], keyof typeof badgeTones> = { drop: "red", low: "red", slipping: "amber", goals: "amber", flag: "gray" };

export function ManagerOverview() {
  const { user } = useSession();
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  const [allAttention, setAllAttention] = useState(false);

  useEffect(() => {
    let live = true;
    api<Overview>("/api/overview")
      .then((res) => {
        if (!live) return;
        setData(res);
        setError(null);
      })
      .catch((err: Error) => live && setError(err.message));
    return () => {
      live = false;
    };
  }, [version]);

  const first = user.name.split(" ")[0];
  const monthName = data ? monthLabel(data.month.month, "long").split(" ")[0] : "";

  return (
    <>
      <PageHeader
        title={`${greeting()}, ${first}`}
        description="How the team is doing, and who could use a conversation this month."
        actions={
          data &&
          (data.month.nextPending ? (
            <Link
              href={`/manager/reviews/${data.month.nextPending.id}`}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-navy px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-navy-light"
            >
              Continue reviewing
              <Icon icon={faArrowRight} className="text-xs" />
            </Link>
          ) : (
            <span className="inline-flex h-11 items-center gap-2 rounded-lg bg-green-50 px-4 text-sm font-semibold text-green-800 ring-1 ring-green-200">
              <Icon icon={faCircleCheck} />
              All done for {monthName}
            </span>
          ))
        }
      />

      {error ? (
        <div className="space-y-4">
          <EmptyState icon={faCircleExclamation} title="Couldn't load the overview">
            {error}
          </EmptyState>
          <div className="text-center">
            <Button variant="secondary" onClick={() => setVersion((v) => v + 1)}>
              Try again
            </Button>
          </div>
        </div>
      ) : !data ? (
        <OverviewSkeleton />
      ) : !data.team.now ? (
        <EmptyState icon={faSeedling} title="No reviews yet">
          Once you&apos;ve written a few reviews, team averages and trends will show up here.
        </EmptyState>
      ) : (
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <ProgressCard data={data} />
            <Stat title="Team average" note={`Latest review for ${data.team.basedOn} people`}>
              <span className="text-3xl font-bold text-navy tabular-nums">{data.team.now.average.toFixed(1)}</span>
              <span className="text-sm text-gray-400">/ 5</span>
              <Change value={data.team.change} className="ml-auto" />
            </Stat>
            {data.team.lowest && (
              <Stat title="Area to watch" note="Lowest team average right now">
                <span className={`rounded-md px-1.5 text-2xl font-bold tabular-nums ring-1 ring-inset ${scoreTone(Math.round(data.team.lowest.value))}`}>
                  {data.team.lowest.value.toFixed(1)}
                </span>
                <span className="truncate text-sm font-medium text-gray-700">{data.team.lowest.label}</span>
              </Stat>
            )}
            <FlagsCard flags={data.flags} />
          </div>

          <div className="grid items-start gap-5 lg:grid-cols-2">
            <Card title="Team trend" action={<span className="hidden text-xs text-gray-400 sm:inline">Everyone reviewed that month</span>}>
              {data.trend.length >= 2 ? (
                <ScoreChart reviews={data.trend} height={250} label="Team average by area, by month" zoom />
              ) : (
                <p className="py-10 text-center text-sm text-gray-500">The trend shows up once two months are mostly reviewed.</p>
              )}
            </Card>
            <Card title="By department" action={<span className="text-xs text-gray-400">Latest average</span>}>
              <DepartmentChart departments={data.departments} height={250} />
            </Card>
          </div>

          <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <Card
              title="Needs attention"
              icon={<Icon icon={faTriangleExclamation} className="text-xs text-amber-500" />}
              action={<span className="text-xs text-gray-400">{data.attention.length} people</span>}
            >
              {data.attention.length ? (
                <>
                  <ul className="-mx-2 divide-y divide-gray-100">
                    {(allAttention ? data.attention : data.attention.slice(0, 6)).map((p) => (
                      <li key={p.id} className="flex flex-col gap-2 px-2 py-3 sm:flex-row sm:items-center">
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <Avatar id={p.id} name={p.name} />
                          <div className="min-w-0">
                            <Link href={`/manager/team/${p.id}`} className="block truncate font-medium text-gray-900 hover:underline hover:underline-offset-4">
                              {p.name}
                            </Link>
                            <p className="truncate text-xs text-gray-500">
                              {p.department}
                              {p.latest !== null && ` · latest ${p.latest.toFixed(1)}`}
                            </p>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 sm:justify-end">
                          {p.reasons.map((r) => (
                            <Badge key={r.label} tone={REASON_TONE[r.kind]}>
                              {r.label}
                            </Badge>
                          ))}
                        </div>
                      </li>
                    ))}
                  </ul>
                  {data.attention.length > 6 && (
                    <button type="button" onClick={() => setAllAttention((v) => !v)} className="mt-2 text-xs font-semibold text-navy-light hover:underline hover:underline-offset-4">
                      {allAttention ? "Show fewer" : `Show all ${data.attention.length}`}
                    </button>
                  )}
                </>
              ) : (
                <p className="text-sm text-gray-500">Nobody stands out right now. Nice.</p>
              )}
            </Card>

            <Card title="Shout-outs" icon={<Icon icon={faHandsClapping} className="text-xs text-green-600" />}>
              {data.shoutouts.length ? (
                <ul className="space-y-3">
                  {data.shoutouts.map((p) => (
                    <li key={p.id} className="flex items-center gap-3">
                      <Avatar id={p.id} name={p.name} />
                      <div className="min-w-0 flex-1">
                        <Link href={`/manager/team/${p.id}`} className="block truncate font-medium text-gray-900 hover:underline hover:underline-offset-4">
                          {p.name}
                        </Link>
                        <p className="truncate text-xs text-gray-500">
                          {p.change && p.change > 0 ? `Up ${p.change.toFixed(1)} since last review` : "Consistently strong"}
                        </p>
                      </div>
                      {p.topPerformer ? (
                        <Badge tone="green" icon={FLAG_META.top_performer.icon}>
                          Top performer
                        </Badge>
                      ) : (
                        <Change value={p.change} />
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-gray-500">No big jumps since the last reviews.</p>
              )}
            </Card>
          </div>

          <Card
            title={`Goals for ${monthLabel(data.month.month)}`}
            icon={<Icon icon={faBullseye} className="text-xs text-navy-light" />}
            action={
              <Link href="/manager/goals" className="text-xs font-semibold text-navy-light hover:underline hover:underline-offset-4">
                All goals →
              </Link>
            }
          >
            <GoalRecord met={data.goals.met} partly={data.goals.partly} missed={data.goals.missed} />
            {data.goals.open.length ? (
              <ul className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {data.goals.open.map((g) => (
                  <li key={g.id} className="rounded-xl border border-gray-200 p-3.5">
                    <Link href={`/manager/team/${g.employee_id}`} className="text-xs font-semibold text-navy-light hover:underline hover:underline-offset-4">
                      {g.name}
                    </Link>
                    <p className="mt-1 text-sm text-gray-800">{g.text}</p>
                    {g.measure && <p className="mt-0.5 text-xs text-gray-500">{g.measure}</p>}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-sm text-gray-500">No open goals for this month.</p>
            )}
          </Card>
        </div>
      )}
    </>
  );
}

function Stat({ title, note, children, href }: { title: string; note: string; children: ReactNode; href?: string }) {
  const body = (
    <>
      <p className="text-xs font-medium text-gray-500">{title}</p>
      <div className="mt-2 flex items-center gap-2">{children}</div>
      <p className="mt-2 truncate text-xs text-gray-400">{note}</p>
    </>
  );
  const cls = "block rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-200";
  return href ? (
    <Link href={href} className={`${cls} transition hover:ring-navy-light/40`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

function ProgressCard({ data }: { data: Overview }) {
  const { reviewed, total, month } = data.month;
  const pct = total ? reviewed / total : 0;
  const r = 26;
  const c = 2 * Math.PI * r;
  return (
    <Link href="/manager/reviews" className="flex items-center gap-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-200 transition hover:ring-navy-light/40">
      <svg viewBox="0 0 64 64" className="h-16 w-16 shrink-0 -rotate-90" role="img" aria-label={`${reviewed} of ${total} reviewed`}>
        <circle cx="32" cy="32" r={r} fill="none" stroke="#eef0f4" strokeWidth="7" />
        <circle
          cx="32"
          cy="32"
          r={r}
          fill="none"
          stroke={pct === 1 ? "#16a34a" : "#257de0"}
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
          className="transition-[stroke-dashoffset] duration-700 ease-out motion-reduce:transition-none"
        />
      </svg>
      <div className="min-w-0">
        <p className="text-xs font-medium text-gray-500">{monthLabel(month)} reviews</p>
        <p className="mt-1 text-2xl font-bold text-navy tabular-nums">
          {reviewed} <span className="text-sm font-medium text-gray-500">of {total}</span>
        </p>
        <p className="text-xs text-gray-400">{total - reviewed ? `${total - reviewed} left to write` : "Everyone's done"}</p>
      </div>
    </Link>
  );
}

function FlagsCard({ flags }: { flags: Overview["flags"] }) {
  const total = Object.values(flags).reduce((a, b) => a + (b ?? 0), 0);
  return (
    <Stat title="Flagged" note="Open Team → Flagged" href="/manager/team/flagged">
      <span className="text-3xl font-bold text-navy tabular-nums">{total}</span>
      <span className="flex flex-wrap gap-1">
        {FLAG_TYPES.filter((t) => flags[t]).map((t) => (
          <Badge key={t} tone={FLAG_META[t].tone} icon={FLAG_META[t].icon}>
            {flags[t]}
            <span className="sr-only"> {FLAG_META[t].label}</span>
          </Badge>
        ))}
        {!total && <Icon icon={faFlag} className="text-gray-300" />}
      </span>
    </Stat>
  );
}

function OverviewSkeleton() {
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-[118px] rounded-2xl" />
        ))}
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Skeleton className="h-80 rounded-2xl" />
        <Skeleton className="h-80 rounded-2xl" />
      </div>
      <Skeleton className="h-64 rounded-2xl" />
    </div>
  );
}
