"use client";

import Link from "next/link";
import { useEffect } from "react";
import { faBullseye, faCalendarDays, faCommentDots, faSeedling, faWandMagicSparkles } from "@fortawesome/free-solid-svg-icons";
import { useSession } from "@/components/RequireRole";
import { ScoreChart } from "@/components/reviews/ScoreChart";
import { ScoreChips, scoreTone } from "@/components/reviews/ScoreChips";
import { GoalLine } from "@/components/reviews/TimelineList";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { Icon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";
import { growthSummary, latestChange } from "@/lib/insights";
import { currentMonth, DIMENSIONS, monthLabel } from "@/lib/reviews";
import { Card, Change, MyData } from "./bits";
import { useMyProgress } from "./MyProgress";

export function MyOverview() {
  const { user } = useSession();
  const { data, isNew, markSeen } = useMyProgress();
  const first = user.name.split(" ")[0];

  // they've looked at the overview, so the sidebar dot can go
  useEffect(() => {
    if (data) markSeen();
  }, [data, markSeen]);

  return (
    <>
      <PageHeader title={`Hi ${first}`} description="Here's how your monthly check-ins are going." />
      <MyData>
        {({ reviews, goals, manager }) => {
          if (!reviews.length) {
            return (
              <EmptyState icon={faSeedling} title="No reviews yet">
                Your first review will show up here after your manager writes it.
              </EmptyState>
            );
          }

          const thisMonth = currentMonth();
          const latest = reviews[0];
          const change = latestChange(reviews)!;
          const summary = growthSummary(reviews, goals);
          const openGoals = goals.filter((g) => g.target_month === thisMonth && g.status === "open");
          const fresh = isNew(latest);

          return (
            <div className="space-y-5">
              {latest.month !== thisMonth ? (
                <p className="flex items-start gap-2.5 rounded-xl bg-sky-50 px-4 py-3 text-sm text-sky-900 ring-1 ring-sky-200">
                  <Icon icon={faCalendarDays} className="mt-0.5 text-sky-600" />
                  <span>
                    Your {monthLabel(thisMonth, "long").split(" ")[0]} review isn&apos;t in yet. You&apos;ll see it here when {manager ?? "your manager"} writes
                    it.
                  </span>
                </p>
              ) : (
                fresh && (
                  <p className="flex animate-fade-up items-center gap-2.5 rounded-xl bg-green-50 px-4 py-3 text-sm text-green-900 ring-1 ring-green-200">
                    <Icon icon={faCommentDots} className="text-green-600" />
                    Your {monthLabel(thisMonth)} review is in. Have a read below.
                  </p>
                )
              )}

              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Stat label="Average" note={monthLabel(latest.month, "short")}>
                  <span className="text-2xl font-bold text-navy tabular-nums">{change.average.now.toFixed(1)}</span>
                  <span className="text-sm text-gray-400">/ 5</span>
                  <Change value={change.average.change} className="ml-auto" />
                </Stat>
                {DIMENSIONS.map((d) => (
                  <Stat key={d.key} label={d.label}>
                    <span className={`rounded-md px-1.5 text-2xl font-bold tabular-nums ring-1 ring-inset ${scoreTone(change[d.key].now)}`}>{change[d.key].now}</span>
                    <Change value={change[d.key].change} className="ml-auto" />
                  </Stat>
                ))}
              </div>

              <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
                <Card title="Your scores over time" action={<span className="text-xs text-gray-400">{reviews.length} months</span>}>
                  <ScoreChart reviews={reviews} height={260} />
                </Card>
                <Card title="Your growth summary" icon={<Icon icon={faWandMagicSparkles} className="text-xs text-navy-light" />}>
                  <ul className="space-y-2.5">
                    {summary.map((line) => (
                      <li key={line} className="flex gap-2.5 text-sm leading-relaxed text-gray-700">
                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-navy-light" />
                        {line}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-4 text-xs text-gray-400">
                    Based on your last {reviews.length} {reviews.length === 1 ? "review" : "reviews"}.
                  </p>
                </Card>
              </div>

              <div className="grid items-start gap-5 lg:grid-cols-2">
                <Card
                  title="Latest feedback"
                  icon={<Icon icon={faCommentDots} className="text-xs text-navy-light" />}
                  action={
                    <Link href="/me/timeline" className="text-xs font-semibold text-navy-light hover:underline hover:underline-offset-4">
                      See full timeline →
                    </Link>
                  }
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-sm font-semibold text-gray-800">
                      {monthLabel(latest.month)}
                      {fresh && <Badge tone="blue">New</Badge>}
                    </span>
                    <ScoreChips scores={latest} />
                  </div>
                  <p className="mt-2 text-sm leading-relaxed whitespace-pre-line text-gray-600">{latest.comment}</p>
                  {latest.manager_name && <p className="mt-1.5 text-xs text-gray-400">— {latest.manager_name}</p>}
                </Card>

                <Card
                  title={`Goals for ${monthLabel(thisMonth)}`}
                  icon={<Icon icon={faBullseye} className="text-xs text-navy-light" />}
                  action={
                    <Link href="/me/goals" className="text-xs font-semibold text-navy-light hover:underline hover:underline-offset-4">
                      All goals →
                    </Link>
                  }
                >
                  {openGoals.length ? (
                    <ul className="space-y-3">
                      {openGoals.map((g) => (
                        <GoalLine key={g.id} goal={g} />
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-gray-500">No goals set for this month.</p>
                  )}
                </Card>
              </div>
            </div>
          );
        }}
      </MyData>
    </>
  );
}

function Stat({ label, note, children }: { label: string; note?: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-gray-200">
      <p className="flex items-baseline justify-between gap-2 text-xs text-gray-500">
        <span className="truncate">{label}</span>
        {note && <span className="shrink-0 text-gray-400">{note}</span>}
      </p>
      <div className="mt-2 flex items-center gap-1.5">{children}</div>
    </div>
  );
}
