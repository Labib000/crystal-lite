"use client";

import { useEffect, useState } from "react";
import { faCircleCheck, faCrosshairs, faWandMagicSparkles } from "@fortawesome/free-solid-svg-icons";
import { Icon } from "@/components/ui/Icon";
import { Skeleton } from "@/components/ui/Skeleton";
import { api } from "@/lib/api";
import type { GrowthSummary } from "@/lib/ai/growth";
import type { Goal } from "@/lib/goals";
import { growthSummary } from "@/lib/insights";
import type { Review } from "@/lib/reviews";
import { Card } from "./bits";

type State = { key: string; summary: GrowthSummary | null; failed: boolean };

export function GrowthSummaryCard({ reviews, goals, manager }: { reviews: Review[]; goals: Goal[]; manager: string | null }) {
  // a new or edited review means a new summary
  const key = `${reviews[0]?.id}:${reviews[0]?.updated_at}:${reviews.length}`;
  const [state, setState] = useState<State | null>(null);

  useEffect(() => {
    let live = true;
    api<{ summary: GrowthSummary | null }>("/api/ai/growth-summary")
      .then((res) => live && setState({ key, summary: res.summary, failed: !res.summary }))
      .catch(() => live && setState({ key, summary: null, failed: true }));
    return () => {
      live = false;
    };
  }, [key]);

  const loading = !state || state.key !== key;
  const ai = !loading && !state.failed ? state.summary : null;
  const icon = <Icon icon={faWandMagicSparkles} className="text-xs text-navy-light" />;
  const count = `${reviews.length} ${reviews.length === 1 ? "review" : "reviews"}`;

  if (loading) {
    return (
      <Card title="Your growth summary" icon={icon}>
        <div className="space-y-2.5" aria-busy="true" aria-label="Writing your summary">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="mt-4 h-16 w-full rounded-xl" />
        </div>
      </Card>
    );
  }

  if (!ai) {
    // no AI right now, so the plain rules do the job quietly
    return (
      <Card title="Your growth summary" icon={icon}>
        <ul className="space-y-2.5">
          {growthSummary(reviews, goals).map((line) => (
            <li key={line} className="flex gap-2.5 text-sm leading-relaxed text-gray-700">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-navy-light" />
              {line}
            </li>
          ))}
        </ul>
        <p className="mt-4 text-xs text-gray-400">Based on your last {count}.</p>
      </Card>
    );
  }

  return (
    <Card title="Your growth summary" icon={icon}>
      <div className="animate-fade-in space-y-4">
        <p className="text-sm leading-relaxed font-medium text-gray-900">{ai.trend_sentence}</p>

        <div>
          <h3 className="mb-1.5 text-xs font-semibold tracking-wide text-gray-500 uppercase">Going well</h3>
          <ul className="space-y-1.5">
            {ai.strengths.map((s) => (
              <li key={s} className="flex gap-2 text-sm leading-relaxed text-gray-700">
                <Icon icon={faCircleCheck} className="mt-1 text-xs text-green-600" />
                {s}
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl bg-amber-50 p-3 ring-1 ring-amber-200">
          <h3 className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-amber-800 uppercase">
            <Icon icon={faCrosshairs} className="text-[10px]" />
            Focus on: {ai.focus_area.area}
          </h3>
          <p className="mt-1 text-sm leading-relaxed text-amber-950">{ai.focus_area.why}</p>
        </div>

        <div>
          <h3 className="mb-1.5 text-xs font-semibold tracking-wide text-gray-500 uppercase">Try this month</h3>
          <ol className="space-y-2">
            {ai.actions.map((a, i) => (
              <li key={a} className="flex gap-2.5 text-sm leading-relaxed text-gray-700">
                <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-navy text-[11px] font-semibold text-white">{i + 1}</span>
                {a}
              </li>
            ))}
          </ol>
        </div>
      </div>
      <p className="mt-4 text-xs text-gray-400">
        Written by AI from your {count} and goals. Talk to {manager ?? "your manager"} if something looks off.
      </p>
    </Card>
  );
}
