"use client";

import { useRef, type KeyboardEvent } from "react";
import { SCORE_LABELS } from "@/lib/reviews";

type Props = {
  label: string;
  value: number | null;
  onChange: (v: number) => void;
  previous?: number | null;
  error?: string;
};

export function ScorePicker({ label, value, onChange, previous, error }: Props) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  // arrow keys move between scores like a normal radio group
  function onKey(e: KeyboardEvent, current: number) {
    const next = e.key === "ArrowRight" || e.key === "ArrowUp" ? current + 1 : e.key === "ArrowLeft" || e.key === "ArrowDown" ? current - 1 : null;
    if (next === null) return;
    e.preventDefault();
    const clamped = Math.min(5, Math.max(1, next));
    onChange(clamped);
    refs.current[clamped]?.focus();
  }

  const focusable = value ?? 1;

  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <span id={`score-${label}`} className="text-sm font-medium text-gray-800">
          {label}
        </span>
        <span className="text-xs text-gray-500">
          {value ? (
            <span className="font-medium text-navy-light">{SCORE_LABELS[value]}</span>
          ) : previous ? (
            `Last month: ${previous} · ${SCORE_LABELS[previous]}`
          ) : (
            "Not scored yet"
          )}
        </span>
      </div>
      <div role="radiogroup" aria-labelledby={`score-${label}`} className="grid grid-cols-5 gap-1.5 sm:gap-2">
        {[1, 2, 3, 4, 5].map((n) => {
          const selected = value === n;
          return (
            <button
              key={n}
              ref={(el) => {
                refs.current[n] = el;
              }}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={`${n} - ${SCORE_LABELS[n]}`}
              tabIndex={n === focusable ? 0 : -1}
              onClick={() => onChange(n)}
              onKeyDown={(e) => onKey(e, n)}
              className={`relative flex h-14 flex-col items-center justify-center rounded-xl border text-center transition duration-150 motion-reduce:transition-none ${
                selected
                  ? "scale-[1.03] border-navy bg-navy text-white shadow-md"
                  : "border-gray-200 bg-white text-gray-700 hover:-translate-y-0.5 hover:border-navy-light/50 hover:shadow-sm"
              } ${error && !value ? "border-red-300" : ""}`}
            >
              <span className="text-lg leading-none font-bold">{n}</span>
              <span className={`mt-1 hidden text-[10px] leading-none font-medium sm:block ${selected ? "text-white/80" : "text-gray-500"}`}>
                {SCORE_LABELS[n]}
              </span>
              {previous === n && !selected && (
                <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-sky-400" title="Last month's score" />
              )}
            </button>
          );
        })}
      </div>
      {error && !value && <p className="mt-1.5 text-xs text-red-600">{error}</p>}
    </div>
  );
}
