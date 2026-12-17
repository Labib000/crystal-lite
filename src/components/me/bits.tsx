"use client";

import type { ReactNode } from "react";
import { faCircleExclamation } from "@fortawesome/free-solid-svg-icons";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { useMyProgress } from "./MyProgress";

// loading and error handling shared by the /me pages
export function MyData({ children, skeleton }: { children: (data: NonNullable<ReturnType<typeof useMyProgress>["data"]>) => ReactNode; skeleton?: ReactNode }) {
  const { data, error, retry } = useMyProgress();
  if (error) {
    return (
      <div className="space-y-4">
        <EmptyState icon={faCircleExclamation} title="Couldn't load your reviews">
          {error}
        </EmptyState>
        <div className="text-center">
          <Button variant="secondary" onClick={retry}>
            Try again
          </Button>
        </div>
      </div>
    );
  }
  if (!data) {
    return (
      skeleton ?? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-24 rounded-2xl" />
            ))}
          </div>
          <Skeleton className="h-72 rounded-2xl" />
        </div>
      )
    );
  }
  return <>{children(data)}</>;
}

export { Card, Change } from "@/components/ui/Card";
