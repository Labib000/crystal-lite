"use client";

import { useEffect, useRef } from "react";
import { faSeedling } from "@fortawesome/free-solid-svg-icons";
import { ScoreChart } from "@/components/reviews/ScoreChart";
import { TimelineList } from "@/components/reviews/TimelineList";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeader } from "@/components/ui/PageHeader";
import { Pagination } from "@/components/ui/Pagination";
import { usePage } from "@/components/ui/usePage";
import { monthLabel } from "@/lib/reviews";
import { Card, MyData } from "./bits";
import { useMyProgress } from "./MyProgress";

export function MyTimeline() {
  const { data, isNew, markSeen } = useMyProgress();
  const paging = usePage(data?.reviews.length ?? 0);
  const listTop = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (data) markSeen();
  }, [data, markSeen]);

  return (
    <>
      <PageHeader title="Timeline" description="Every monthly review, newest first, with your manager's feedback and how your goals went." />
      <MyData>
        {({ reviews, goals }) =>
          !reviews.length ? (
            <EmptyState icon={faSeedling} title="Nothing here yet">
              Your first review will show up here after your manager writes it.
            </EmptyState>
          ) : (
            <div className="space-y-5">
              <Card
                title="Scores over time"
                action={
                  <span className="text-xs text-gray-400">
                    {monthLabel(reviews[reviews.length - 1].month, "short")} to {monthLabel(reviews[0].month, "short")}
                  </span>
                }
              >
                <ScoreChart reviews={reviews} height={240} />
              </Card>
              <div ref={listTop} className="scroll-mt-24" />
              <Card title="Monthly reviews">
                <TimelineList reviews={paging.slice(reviews)} goals={goals} isNew={isNew} />
                <Pagination
                  page={paging.page}
                  pageCount={paging.pageCount}
                  total={reviews.length}
                  pageSize={paging.pageSize}
                  noun={["review", "reviews"]}
                  onChange={(p) => {
                    paging.setPage(p);
                    listTop.current?.scrollIntoView({ behavior: "smooth", block: "start" });
                  }}
                />
              </Card>
            </div>
          )
        }
      </MyData>
    </>
  );
}
