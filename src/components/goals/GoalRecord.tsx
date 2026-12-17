import { Icon } from "@/components/ui/Icon";
import { GOAL_META } from "@/lib/goals";

// met / partly / missed as one bar with labels underneath
export function GoalRecord({ met, partly, missed }: { met: number; partly: number; missed: number }) {
  const total = met + partly + missed;
  if (!total) return <p className="text-sm text-gray-500">No goals have been checked yet.</p>;
  const parts = [
    { key: "met", n: met, colour: "bg-green-500" },
    { key: "partly", n: partly, colour: "bg-amber-400" },
    { key: "missed", n: missed, colour: "bg-red-500" },
  ] as const;
  return (
    <div>
      <div className="flex h-2.5 gap-0.5 overflow-hidden rounded-full bg-gray-100" role="img" aria-label={`Goals: ${met} met, ${partly} partly, ${missed} missed`}>
        {parts.map((p) => p.n > 0 && <span key={p.key} className={p.colour} style={{ width: `${(p.n / total) * 100}%` }} />)}
      </div>
      <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-600">
        {parts.map((p) => (
          <span key={p.key} className="inline-flex items-center gap-1.5">
            <Icon icon={GOAL_META[p.key].icon} className={`text-[10px] ${p.key === "met" ? "text-green-600" : p.key === "partly" ? "text-amber-500" : "text-red-600"}`} />
            {GOAL_META[p.key].label} {p.n}
          </span>
        ))}
        <span className="text-gray-400">of {total} checked</span>
      </p>
    </div>
  );
}
