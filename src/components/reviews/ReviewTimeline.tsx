"use client";

import { useEffect, useState } from "react";
import { DIMENSIONS, monthLabel, type Review } from "@/lib/reviews";
import { api } from "@/lib/api";
import type { Goal } from "@/lib/goals";
import { Skeleton } from "@/components/ui/Skeleton";
import { ScoreChart } from "./ScoreChart";
import { scoreTone } from "./ScoreChips";
import { TimelineList } from "./TimelineList";

// chart + per-area averages + every review (and its goals), newest first
export function ReviewTimeline({ employeeId, refreshKey }: { employeeId: string; refreshKey?: unknown }) {
  const [reviews, setReviews] = useState<Review[] | null>(null);
  const [goals, setGoals] = useState<Goal[]>([]);

  useEffect(() => {
    let live = true;
    Promise.all([
      api<{ reviews: Review[] }>(`/api/employees/${employeeId}/reviews`),
      api<{ goals: Goal[] }>(`/api/employees/${employeeId}/goals`).catch(() => ({ goals: [] })),
    ])
      .then(([r, g]) => {
        if (!live) return;
        setReviews(r.reviews);
        setGoals(g.goals);
      })
      .catch(() => live && setReviews([]));
    return () => {
      live = false;
    };
  }, [employeeId, refreshKey]);

  if (!reviews) return <Skeleton className="h-72 rounded-2xl" />;

  if (!reviews.length) {
    return (
      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-200">
        <h2 className="text-sm font-semibold text-gray-900">Performance</h2>
        <p className="mt-2 text-sm text-gray-500">No reviews yet. Their first one will show up here.</p>
      </section>
    );
  }

  const averages = DIMENSIONS.map((d) => ({
    ...d,
    value: Math.round((reviews.reduce((sum, r) => sum + r[d.key], 0) / reviews.length) * 10) / 10,
  }));

  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-200 sm:p-6">
      <div className="flex flex-col gap-4 lg:flex-row">
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-semibold text-gray-900">Performance</h2>
          <p className="mb-3 text-xs text-gray-500">
            {reviews.length} {reviews.length === 1 ? "review" : "reviews"} · {monthLabel(reviews[reviews.length - 1].month, "short")} to{" "}
            {monthLabel(reviews[0].month, "short")}
          </p>
          <ScoreChart reviews={reviews} height={260} />
        </div>
        <div className="grid grid-cols-3 gap-2 lg:w-44 lg:grid-cols-1 lg:content-start lg:pt-9">
          {averages.map((a) => (
            <div key={a.key} className="rounded-xl bg-gray-50 px-3 py-2.5">
              <p className="truncate text-xs text-gray-500">{a.label}</p>
              <p className="mt-0.5 flex items-baseline gap-1">
                <span className={`rounded px-1 text-lg font-bold tabular-nums ring-1 ring-inset ${scoreTone(Math.round(a.value))}`}>{a.value.toFixed(1)}</span>
                <span className="text-xs text-gray-400">avg</span>
              </p>
            </div>
          ))}
        </div>
      </div>

      <h3 className="mt-6 mb-3 text-sm font-semibold text-gray-900">Timeline</h3>
      <TimelineList reviews={reviews} goals={goals} />
    </section>
  );
}
