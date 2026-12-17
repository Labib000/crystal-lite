import { average, DIMENSIONS, type Scores } from "@/lib/reviews";

export function scoreTone(v: number) {
  if (v <= 2) return "bg-red-50 text-red-700 ring-red-200";
  if (v === 3) return "bg-amber-50 text-amber-800 ring-amber-200";
  return "bg-green-50 text-green-700 ring-green-200";
}

export function ScoreChips({ scores, showAverage = true }: { scores: Scores; showAverage?: boolean }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      {DIMENSIONS.map((d) => (
        <span
          key={d.key}
          title={`${d.label}: ${scores[d.key]}/5`}
          className={`inline-flex h-6 items-center gap-1 rounded-md px-1.5 text-xs font-semibold tabular-nums ring-1 ring-inset ${scoreTone(scores[d.key])}`}
        >
          <span className="font-medium opacity-60">{d.short}</span>
          {scores[d.key]}
        </span>
      ))}
      {showAverage && <span className="ml-1 text-sm font-semibold text-gray-900 tabular-nums">{average(scores).toFixed(1)}</span>}
    </span>
  );
}
