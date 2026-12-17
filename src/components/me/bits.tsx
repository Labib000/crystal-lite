"use client";

import type { ReactNode } from "react";
import { faArrowDown, faArrowUp, faCircleExclamation, faMinus } from "@fortawesome/free-solid-svg-icons";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Icon } from "@/components/ui/Icon";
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

export function Change({ value, className = "" }: { value: number | null; className?: string }) {
  if (value === null) return null;
  const up = value > 0;
  const flat = value === 0;
  return (
    <span
      className={`inline-flex items-center gap-1 text-xs font-medium ${flat ? "text-gray-400" : up ? "text-green-600" : "text-red-600"} ${className}`}
      title="Change since the month before"
    >
      <Icon icon={flat ? faMinus : up ? faArrowUp : faArrowDown} className="text-[10px]" />
      {flat ? "same" : `${up ? "+" : "−"}${Math.abs(value) % 1 ? Math.abs(value).toFixed(1) : Math.abs(value)}`}
      <span className="sr-only">since the month before</span>
    </span>
  );
}

export function Card({ title, icon, action, children, className = "" }: { title: string; icon?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-200 sm:p-6 ${className}`}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-gray-900">
          {icon}
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}
