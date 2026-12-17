"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { faArrowLeft, faArrowRight, faCircleCheck, faCircleExclamation, faClockRotateLeft, faSeedling } from "@fortawesome/free-solid-svg-icons";
import { useSession } from "@/components/RequireRole";
import { Avatar } from "@/components/team/bits";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Textarea } from "@/components/ui/Field";
import { Icon } from "@/components/ui/Icon";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toast";
import { api, ApiError } from "@/lib/api";
import {
  COMMENT_MAX,
  currentMonth,
  DIMENSIONS,
  monthLabel,
  reviewProblems,
  shiftMonth,
  type Dimension,
  type MonthEntry,
  type Review,
} from "@/lib/reviews";
import { MonthSwitcher } from "./MonthSwitcher";
import { ScoreChart } from "./ScoreChart";
import { ScoreChips } from "./ScoreChips";
import { ScorePicker } from "./ScorePicker";
import { useMonthParam } from "./useMonthParam";

type Person = { id: string; name: string; username: string; department: string; status: "active" | "archived" };
type History = { employee: Person; reviews: Review[] };

export function ReviewEditor() {
  const { id } = useParams<{ id: string }>();
  const { user } = useSession();
  const [month, setMonth] = useMonthParam();
  const [data, setData] = useState<History | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  // next: who's left, "done" when the list came back with nobody pending, "unknown" if we couldn't check
  const [saved, setSaved] = useState<{ month: string; next: MonthEntry["employee"] | "done" | "unknown" } | null>(null);
  const dirty = useRef(false);
  const banner = useRef<HTMLDivElement>(null);

  // on phones the form is long, so bring the "next pending" banner into view
  useEffect(() => {
    if (saved) banner.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [saved]);

  useEffect(() => {
    let live = true;
    api<History>(`/api/employees/${id}/reviews`)
      .then((res) => live && setData(res))
      .catch((err: Error) => live && setError(err.message));
    return () => {
      live = false;
    };
  }, [id, version]);

  function changeMonth(next: string) {
    if (dirty.current && !window.confirm("You have unsaved changes. Switch month anyway?")) return;
    dirty.current = false;
    setSaved(null);
    setMonth(next);
  }

  async function afterSave() {
    setVersion((v) => v + 1);
    // find who's next, so the manager can keep going
    let next: MonthEntry["employee"] | "done" | "unknown" = "unknown";
    try {
      const list = await api<{ entries: MonthEntry[] }>(`/api/reviews?month=${month}`);
      const pending = list.entries.filter((e) => !e.review && e.employee.id !== id);
      next = pending.find((e) => e.employee.name.localeCompare(data?.employee.name ?? "") > 0)?.employee ?? pending[0]?.employee ?? "done";
    } catch {
      // no list, no claims about who's left
    }
    setSaved({ month, next });
  }

  const back = (
    <Link href={month === currentMonth() ? "/manager/reviews" : `/manager/reviews?month=${month}`} className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-gray-500 transition hover:text-navy">
      <Icon icon={faArrowLeft} className="text-xs" />
      Back to reviews
    </Link>
  );

  if (id === user.id) {
    return (
      <>
        {back}
        <EmptyState icon={faCircleExclamation} title="You can't review yourself" />
      </>
    );
  }
  if (error) {
    return (
      <>
        {back}
        <EmptyState icon={faCircleExclamation} title="Couldn't open this review">
          {error}
        </EmptyState>
      </>
    );
  }
  if (!data) {
    return (
      <>
        {back}
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
          <Skeleton className="h-[520px] rounded-2xl" />
          <Skeleton className="h-80 rounded-2xl" />
        </div>
      </>
    );
  }

  const { employee, reviews } = data;
  const existing = reviews.find((r) => r.month === month) ?? null;
  const previous = reviews.find((r) => r.month === shiftMonth(month, -1)) ?? null;
  const context = reviews.filter((r) => r.month < month);

  return (
    <>
      {back}

      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <Avatar id={employee.id} name={employee.name} />
          <div className="min-w-0">
            <h1 className="truncate text-xl font-bold tracking-tight text-navy sm:text-2xl">
              {existing ? "Edit review" : "Review"} · {employee.name}
            </h1>
            <p className="truncate text-sm text-gray-500">
              {employee.department} · {monthLabel(month)}
            </p>
          </div>
        </div>
        <MonthSwitcher month={month} onChange={changeMonth} />
      </div>

      {employee.status !== "active" ? (
        <Alert tone="warning">{employee.name} is archived. Restore them from Team → Archived to write a review.</Alert>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
          <div className="space-y-4">
            {saved?.month === month && (
              <div ref={banner} className="flex scroll-mt-24 animate-fade-up flex-col gap-3 rounded-2xl bg-green-50 p-4 ring-1 ring-green-200 sm:flex-row sm:items-center">
                <p className="flex flex-1 items-center gap-2 text-sm font-medium text-green-800">
                  <Icon icon={faCircleCheck} />
                  Saved {employee.name}&apos;s review for {monthLabel(month)}.
                </p>
                {typeof saved.next === "object" ? (
                  <Link
                    href={`/manager/reviews/${saved.next.id}${month === currentMonth() ? "" : `?month=${month}`}`}
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-green-600 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-green-700"
                  >
                    Next pending: {saved.next.name}
                    <Icon icon={faArrowRight} className="text-xs" />
                  </Link>
                ) : saved.next === "done" ? (
                  <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-green-700">
                    That&apos;s everyone for {monthLabel(month)} 🎉
                    {month !== currentMonth() && (
                      <Link href="/manager/reviews" className="font-semibold text-green-800 underline-offset-4 hover:underline">
                        Go to {monthLabel(currentMonth())} →
                      </Link>
                    )}
                  </span>
                ) : (
                  <Link
                    href={month === currentMonth() ? "/manager/reviews" : `/manager/reviews?month=${month}`}
                    className="text-sm font-semibold text-green-800 underline-offset-4 hover:underline"
                  >
                    Back to the list →
                  </Link>
                )}
              </div>
            )}
            <ReviewForm
              key={`${month}:${existing?.updated_at ?? "new"}`}
              employee={employee}
              month={month}
              existing={existing}
              previous={previous}
              onDirty={(d) => (dirty.current = d)}
              onSaved={afterSave}
            />
          </div>

          <aside className="space-y-4">
            <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-200">
              <h2 className="mb-3 text-sm font-semibold text-gray-900">Last 6 months</h2>
              {context.length ? (
                <ScoreChart reviews={context.slice(0, 6)} height={220} />
              ) : (
                <p className="flex items-center gap-2 rounded-lg bg-gray-50 px-3 py-6 text-sm text-gray-500">
                  <Icon icon={faSeedling} className="text-sky-500" />
                  No earlier reviews - this is their first one.
                </p>
              )}
            </section>
            {context.length > 0 && (
              <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-200">
                <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-gray-900">
                  <Icon icon={faClockRotateLeft} className="text-gray-400" />
                  Earlier feedback
                </h2>
                <ol className="space-y-4">
                  {context.slice(0, 3).map((r) => (
                    <li key={r.id} className="border-l-2 border-gray-100 pl-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-gray-700">{monthLabel(r.month)}</span>
                        <ScoreChips scores={r} showAverage={false} />
                      </div>
                      <p className="mt-1.5 text-sm text-gray-600">{r.comment}</p>
                    </li>
                  ))}
                </ol>
              </section>
            )}
          </aside>
        </div>
      )}
    </>
  );
}

type FormProps = {
  employee: Person;
  month: string;
  existing: Review | null;
  previous: Review | null;
  onDirty: (dirty: boolean) => void;
  onSaved: () => void;
};

function ReviewForm({ employee, month, existing, previous, onDirty, onSaved }: FormProps) {
  const toast = useToast();
  const [scores, setScores] = useState<Record<Dimension, number | null>>({
    output_quality: existing?.output_quality ?? null,
    attendance: existing?.attendance ?? null,
    teamwork: existing?.teamwork ?? null,
  });
  const [comment, setComment] = useState(existing?.comment ?? "");
  const [showErrors, setShowErrors] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const isDirty =
    comment !== (existing?.comment ?? "") || DIMENSIONS.some((d) => scores[d.key] !== (existing?.[d.key] ?? null));

  useEffect(() => {
    onDirty(isDirty);
    if (!isDirty) return;
    // the browser's own "leave site?" prompt
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isDirty, onDirty]);

  const problems = reviewProblems({
    output_quality: scores.output_quality ?? undefined,
    attendance: scores.attendance ?? undefined,
    teamwork: scores.teamwork ?? undefined,
    comment,
  });
  const filled = DIMENSIONS.filter((d) => scores[d.key]).map((d) => scores[d.key] as number);
  const avg = filled.length ? (filled.reduce((a, b) => a + b, 0) / filled.length).toFixed(1) : "–";

  async function submit(e: FormEvent) {
    e.preventDefault();
    setShowErrors(true);
    setServerError(null);
    if (Object.keys(problems).length) return;
    setSaving(true);
    try {
      await api("/api/reviews", { method: "PUT", body: { employee_id: employee.id, month, ...scores, comment: comment.trim() } });
      onDirty(false);
      toast(existing ? "Review updated." : "Review saved.");
      onSaved();
    } catch (err) {
      setServerError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="rounded-2xl bg-white shadow-sm ring-1 ring-gray-200">
      <div className="space-y-6 p-5 sm:p-6">
        {serverError && <Alert tone="error">{serverError}</Alert>}

        {DIMENSIONS.map((d) => (
          <ScorePicker
            key={d.key}
            label={d.label}
            value={scores[d.key]}
            previous={previous?.[d.key] ?? null}
            onChange={(v) => setScores((s) => ({ ...s, [d.key]: v }))}
            error={showErrors ? problems[d.key] : undefined}
          />
        ))}

        <div className="flex items-center justify-between rounded-xl bg-gray-50 px-4 py-3">
          <span className="text-sm text-gray-600">Average</span>
          <span className="text-lg font-bold text-navy tabular-nums">
            {avg}
            <span className="text-sm font-medium text-gray-400"> / 5</span>
          </span>
        </div>

        <Textarea
          label="Comment"
          value={comment}
          onChange={(e) => setComment(e.target.value.slice(0, COMMENT_MAX))}
          rows={5}
          placeholder="What went well this month? What should they focus on next?"
          error={showErrors ? problems.comment : undefined}
          hint={`${comment.trim().length}/${COMMENT_MAX} · they'll see this on their timeline`}
        />
      </div>

      <div className="flex flex-col-reverse gap-3 rounded-b-2xl border-t border-gray-100 bg-gray-50/80 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p className="text-xs text-gray-500">
          {existing
            ? `Last updated ${new Date(existing.updated_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}${existing.manager_name ? ` by ${existing.manager_name}` : ""}`
            : isDirty
              ? "Not saved yet"
              : "Pick a score for each area, then add a comment."}
        </p>
        <Button type="submit" loading={saving} disabled={!!existing && !isDirty} className="sm:min-w-36">
          {existing ? "Update review" : "Save review"}
        </Button>
      </div>
    </form>
  );
}
