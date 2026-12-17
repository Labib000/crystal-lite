"use client";

import { faBullseye, faSeedling } from "@fortawesome/free-solid-svg-icons";
import { GoalLine } from "@/components/reviews/TimelineList";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { Icon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";
import { GOAL_META, type Goal } from "@/lib/goals";
import { currentMonth, monthLabel } from "@/lib/reviews";
import { Card, MyData } from "./bits";

export function MyGoals() {
  return (
    <>
      <PageHeader title="Goals" description="What you and your manager agreed to work on, and how each one went." />
      <MyData>
        {({ goals }) => {
          if (!goals.length) {
            return (
              <EmptyState icon={faSeedling} title="No goals yet">
                Your manager sets them during your monthly review.
              </EmptyState>
            );
          }

          const thisMonth = currentMonth();
          const current = goals.filter((g) => g.status === "open");
          const past = goals.filter((g) => g.status !== "open");
          const count = (s: Goal["status"]) => past.filter((g) => g.status === s).length;
          const byMonth = [...new Set(past.map((g) => g.target_month))].map((m) => ({ month: m, goals: past.filter((g) => g.target_month === m) }));

          return (
            <div className="space-y-5">
              <Card title="Working on now" icon={<Icon icon={faBullseye} className="text-xs text-navy-light" />}>
                {current.length ? (
                  <ul className="grid gap-3 sm:grid-cols-2">
                    {current.map((g) => (
                      <li key={g.id} className="rounded-xl border border-sky-200 bg-sky-50/60 p-4">
                        <p className="text-xs font-medium text-sky-700">{g.target_month === thisMonth ? "This month" : monthLabel(g.target_month)}</p>
                        <p className="mt-1 font-medium text-gray-900">{g.text}</p>
                        {g.measure && <p className="mt-1 text-sm text-gray-500">Done when: {g.measure}</p>}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-gray-500">Nothing open right now. New goals come with your next review.</p>
                )}
              </Card>

              {past.length > 0 && (
                <Card
                  title="Past goals"
                  action={
                    <span className="flex flex-wrap justify-end gap-1.5" aria-label="Your record">
                      {(["met", "partly", "missed"] as const).map((s) => (
                        <Badge key={s} tone={GOAL_META[s].tone} icon={GOAL_META[s].icon}>
                          {GOAL_META[s].label} {count(s)}
                        </Badge>
                      ))}
                    </span>
                  }
                >
                  <div className="space-y-5">
                    {byMonth.map(({ month, goals: list }) => (
                      <div key={month}>
                        <h3 className="mb-2 text-xs font-semibold tracking-wide text-gray-400 uppercase">{monthLabel(month)}</h3>
                        <ul className="space-y-3">
                          {list.map((g) => (
                            <GoalLine key={g.id} goal={g} />
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </Card>
              )}
            </div>
          );
        }}
      </MyData>
    </>
  );
}
