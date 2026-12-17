"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useSession } from "@/components/RequireRole";
import { NavDotsContext } from "@/components/shell/NavDots";
import { api } from "@/lib/api";
import type { Goal } from "@/lib/goals";
import type { Review } from "@/lib/reviews";

type Data = { reviews: Review[]; goals: Goal[]; manager: string | null };

type Ctx = {
  data: Data | null;
  error: string | null;
  isNew: (r: Review) => boolean;
  markSeen: () => void;
  retry: () => void;
};

const MyProgressContext = createContext<Ctx | null>(null);

export function useMyProgress() {
  const ctx = useContext(MyProgressContext);
  if (!ctx) throw new Error("useMyProgress needs <MyProgressProvider>");
  return ctx;
}

const newest = (reviews: Review[]) => reviews.reduce<string | null>((max, r) => (!max || r.updated_at > max ? r.updated_at : max), null);

// loads the signed-in employee's reviews and goals once for every /me page
export function MyProgressProvider({ children }: { children: ReactNode }) {
  const { user } = useSession();
  const seenKey = `cpl_seen_review:${user.id}`;
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  // newSince is fixed when data arrives, so "New" badges stay put for the visit;
  // seen moves forward as soon as they look, which clears the sidebar dot
  const [newSince, setNewSince] = useState<string | null>(null);
  const [seen, setSeen] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    Promise.all([
      api<{ reviews: Review[] }>(`/api/employees/${user.id}/reviews`),
      api<{ goals: Goal[] }>(`/api/employees/${user.id}/goals`),
    ])
      .then(([r, g]) => {
        if (!live) return;
        const latest = newest(r.reviews);
        let stored = localStorage.getItem(seenKey);
        // first visit on this browser: nothing counts as new yet
        if (!stored && latest) {
          localStorage.setItem(seenKey, latest);
          stored = latest;
        }
        setNewSince((prev) => prev ?? stored);
        setSeen(stored);
        setData({ reviews: r.reviews, goals: g.goals, manager: r.reviews.find((x) => x.manager_name)?.manager_name ?? null });
        setError(null);
      })
      .catch((err: Error) => live && setError(err.message));
    return () => {
      live = false;
    };
  }, [user.id, seenKey, version]);

  // pick up a review written while the tab sat in the background
  useEffect(() => {
    const onVisible = () => document.visibilityState === "visible" && setVersion((v) => v + 1);
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);

  const markSeen = useCallback(() => {
    const latest = data && newest(data.reviews);
    if (!latest) return;
    localStorage.setItem(seenKey, latest);
    setSeen(latest);
  }, [data, seenKey]);

  const value = useMemo<Ctx>(
    () => ({
      data,
      error,
      isNew: (r) => !!newSince && r.updated_at > newSince,
      markSeen,
      retry: () => {
        setError(null);
        setVersion((v) => v + 1);
      },
    }),
    [data, error, newSince, markSeen],
  );

  const latest = data && newest(data.reviews);
  const dots = useMemo(() => new Set(latest && seen && latest > seen ? ["/me"] : []), [latest, seen]);

  return (
    <MyProgressContext.Provider value={value}>
      <NavDotsContext.Provider value={dots}>{children}</NavDotsContext.Provider>
    </MyProgressContext.Provider>
  );
}
