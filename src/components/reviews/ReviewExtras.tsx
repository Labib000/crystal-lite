"use client";

import { useId } from "react";
import {
  faArrowsRotate,
  faBullseye,
  faPlus,
  faTriangleExclamation,
  faWandMagicSparkles,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import { Button } from "@/components/ui/Button";
import { inputClass } from "@/components/ui/Field";
import { Icon } from "@/components/ui/Icon";
import type { DraftResult } from "@/lib/ai/draft";
import { GOAL_META, type Goal, type GoalStatus } from "@/lib/goals";

export type NewGoal = { key: string; text: string; measure: string; ai: boolean; include: boolean };
export type AiState = { loading: boolean; error: string | null; draft: DraftResult | null };

export const MAX_NEW_GOALS = 3;
export const goalTextProblem = (g: NewGoal) =>
  g.include && g.text.trim().length > 0 && g.text.trim().length < 5 ? "Write at least 5 characters." : undefined;

export function AiDraftPanel({
  notes,
  onNotes,
  canDraft,
  ai,
  onDraft,
  onUse,
}: {
  notes: string;
  onNotes: (v: string) => void;
  canDraft: boolean;
  ai: AiState;
  onDraft: (again: boolean) => void;
  onUse: () => void;
}) {
  const id = useId();
  return (
    <div className="rounded-xl bg-linear-to-br from-sky-50 to-indigo-50/60 p-4 ring-1 ring-sky-100">
      <label htmlFor={id} className="mb-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm font-medium text-gray-700">
        <Icon icon={faWandMagicSparkles} className="text-xs text-navy-light" />
        Rough notes for AI
        <span className="font-normal text-gray-400">(optional, not saved)</span>
      </label>
      <textarea
        id={id}
        value={notes}
        onChange={(e) => onNotes(e.target.value.slice(0, 1500))}
        rows={2}
        placeholder="e.g. late 3 times, great with new pickers, sorted the cold room labels"
        className={`${inputClass} resize-y`}
      />
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Button type="button" variant="secondary" loading={ai.loading} disabled={!canDraft} onClick={() => onDraft(false)}>
          {!ai.loading && <Icon icon={faWandMagicSparkles} className="text-xs" />}
          {ai.loading ? "Drafting…" : "Draft with AI"}
        </Button>
        {!canDraft && <span className="text-xs text-gray-500">Pick all three scores first.</span>}
      </div>

      {ai.error && (
        <p role="alert" className="mt-3 flex items-start gap-2 text-sm text-amber-800">
          <Icon icon={faTriangleExclamation} className="mt-0.5 text-xs" />
          {ai.error}
        </p>
      )}

      {ai.draft && !ai.loading && (
        <div className="mt-4 animate-fade-up rounded-xl bg-white p-4 shadow-sm ring-1 ring-gray-200" aria-live="polite">
          <p className="mb-2 text-xs font-semibold tracking-wide text-navy-light uppercase">AI draft</p>
          <p className="text-sm leading-relaxed whitespace-pre-line text-gray-800">{ai.draft.draft_comment}</p>

          {ai.draft.warnings.length > 0 && (
            <ul className="mt-3 space-y-1.5" aria-label="Things to double-check">
              {ai.draft.warnings.map((w) => (
                <li key={w} className="flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
                  <Icon icon={faTriangleExclamation} className="mt-0.5 text-xs text-amber-600" />
                  {w}
                </li>
              ))}
            </ul>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Button type="button" onClick={onUse}>
              Use this draft
            </Button>
            <Button type="button" variant="ghost" onClick={() => onDraft(true)}>
              <Icon icon={faArrowsRotate} className="text-xs" />
              Try again
            </Button>
          </div>
          <p className="mt-3 text-xs text-gray-500">Written by AI from your scores, notes and past reviews. Check it before saving.</p>
        </div>
      )}
    </div>
  );
}

const CHOICES: { value: GoalStatus; label: string }[] = [
  { value: "met", label: "Met" },
  { value: "partly", label: "Partly" },
  { value: "missed", label: "Missed" },
  { value: "open", label: "Still open" },
];

const chosen: Record<GoalStatus, string> = {
  met: "bg-green-600 text-white ring-green-600",
  partly: "bg-amber-500 text-white ring-amber-500",
  missed: "bg-red-600 text-white ring-red-600",
  open: "bg-navy text-white ring-navy",
};

export function GoalCheckIn({
  goals,
  statuses,
  evidence,
  onChange,
}: {
  goals: Goal[];
  statuses: Record<string, GoalStatus>;
  evidence: Record<string, string>;
  onChange: (id: string, status: GoalStatus) => void;
}) {
  return (
    <fieldset className="space-y-3">
      <legend className="mb-1 flex items-center gap-2 text-sm font-medium text-gray-700">
        <Icon icon={faBullseye} className="text-xs text-gray-400" />
        How did this month&apos;s goals go?
      </legend>
      {goals.map((g) => (
        <div key={g.id} className="rounded-xl bg-gray-50 p-3 ring-1 ring-gray-100">
          <p className="text-sm font-medium text-gray-900">{g.text}</p>
          {g.measure && <p className="mt-0.5 text-xs text-gray-500">Done when: {g.measure}</p>}
          <div role="radiogroup" aria-label={`Status for: ${g.text}`} className="mt-2.5 flex flex-wrap gap-1.5">
            {CHOICES.map((c) => {
              const on = statuses[g.id] === c.value;
              return (
                <button
                  key={c.value}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => onChange(g.id, c.value)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold ring-1 transition ${on ? chosen[c.value] : "bg-white text-gray-600 ring-gray-200 hover:ring-gray-300"}`}
                >
                  {c.label}
                </button>
              );
            })}
          </div>
          {evidence[g.id] && (
            <p className="mt-2 flex items-start gap-1.5 text-xs text-gray-600">
              <Icon icon={faWandMagicSparkles} className="mt-0.5 text-[10px] text-navy-light" />
              <span>
                <span className="font-medium">AI suggests {GOAL_META[statuses[g.id]]?.label.toLowerCase()}:</span> {evidence[g.id]}
              </span>
            </p>
          )}
        </div>
      ))}
    </fieldset>
  );
}

let seq = 0;
export const blankGoal = (ai = false, text = "", measure = ""): NewGoal => ({ key: `g${++seq}`, text, measure, ai, include: true });

export function NextGoals({
  rows,
  onChange,
  alreadySet,
  nextMonth,
  showErrors,
}: {
  rows: NewGoal[];
  onChange: (rows: NewGoal[]) => void;
  alreadySet: Goal[];
  nextMonth: string;
  showErrors: boolean;
}) {
  const update = (key: string, patch: Partial<NewGoal>) => onChange(rows.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  return (
    <div className="space-y-3">
      <p className="flex items-center gap-2 text-sm font-medium text-gray-700">
        <Icon icon={faBullseye} className="text-xs text-gray-400" />
        Goals for {nextMonth}
        <span className="font-normal text-gray-400">(optional)</span>
      </p>

      {alreadySet.length > 0 && (
        <ul className="space-y-1.5">
          {alreadySet.map((g) => (
            <li key={g.id} className="rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-700">
              {g.text}
              {g.measure && <span className="block text-xs text-gray-500">Done when: {g.measure}</span>}
            </li>
          ))}
        </ul>
      )}

      {rows.map((r, i) => {
        const problem = showErrors ? goalTextProblem(r) : undefined;
        return (
          <div key={r.key} className={`rounded-xl p-3 ring-1 transition ${r.include ? "bg-white ring-gray-200" : "bg-gray-50 opacity-60 ring-gray-100"}`}>
            <div className="mb-2 flex items-center justify-between gap-2">
              {r.ai ? (
                <label className="flex items-center gap-2 text-xs font-medium text-navy-light">
                  <input
                    type="checkbox"
                    checked={r.include}
                    onChange={(e) => update(r.key, { include: e.target.checked })}
                    className="h-4 w-4 rounded border-gray-300 accent-navy"
                  />
                  <Icon icon={faWandMagicSparkles} className="text-[10px]" />
                  Suggested by AI, keep it
                </label>
              ) : (
                <span className="text-xs font-medium text-gray-500">New goal {i + 1}</span>
              )}
              <button
                type="button"
                onClick={() => onChange(rows.filter((x) => x.key !== r.key))}
                aria-label={`Remove goal ${i + 1}`}
                className="grid h-7 w-7 place-items-center rounded-md text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
              >
                <Icon icon={faXmark} className="text-xs" />
              </button>
            </div>
            <input
              aria-label={`Goal ${i + 1}`}
              value={r.text}
              disabled={!r.include}
              onChange={(e) => update(r.key, { text: e.target.value.slice(0, 200) })}
              placeholder="What should they work on?"
              aria-invalid={!!problem}
              className={inputClass}
            />
            {problem && <p className="mt-1 text-xs text-red-600">{problem}</p>}
            <input
              aria-label={`Done when, goal ${i + 1}`}
              value={r.measure}
              disabled={!r.include}
              onChange={(e) => update(r.key, { measure: e.target.value.slice(0, 200) })}
              placeholder="Done when… (e.g. no late starts in January)"
              className={`${inputClass} mt-2`}
            />
          </div>
        );
      })}

      {rows.length < MAX_NEW_GOALS && (
        <Button type="button" variant="ghost" onClick={() => onChange([...rows, blankGoal()])} className="-ml-2">
          <Icon icon={faPlus} className="text-xs" />
          Add goal
        </Button>
      )}
    </div>
  );
}
