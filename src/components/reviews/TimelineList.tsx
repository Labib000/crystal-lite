import { faBullseye, faFlagCheckered } from "@fortawesome/free-solid-svg-icons";
import { Badge } from "@/components/ui/Badge";
import { Icon } from "@/components/ui/Icon";
import { GOAL_META, type Goal } from "@/lib/goals";
import { average, monthLabel, type Review } from "@/lib/reviews";
import { ScoreChips } from "./ScoreChips";

// one card per review, newest first, with the goals that were checked and the ones that were set
export function TimelineList({ reviews, goals = [], isNew }: { reviews: Review[]; goals?: Goal[]; isNew?: (r: Review) => boolean }) {
  return (
    <ol className="relative space-y-6 border-l-2 border-gray-100 pl-5">
      {reviews.map((r) => {
        const checked = goals.filter((g) => g.target_month === r.month && g.status !== "open");
        const set = goals.filter((g) => g.set_in_review_id === r.id);
        const fresh = isNew?.(r);
        return (
          <li key={r.id} className="relative">
            <span
              className={`absolute top-1.5 -left-[27px] h-3 w-3 rounded-full border-2 border-white ring-2 ${
                fresh ? "bg-sky-500 ring-sky-200" : "bg-navy-light ring-navy-light/20"
              }`}
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-sm font-semibold text-gray-800">
                {monthLabel(r.month)}
                {fresh && <Badge tone="blue">New</Badge>}
              </span>
              <span className="flex items-center gap-2">
                <ScoreChips scores={r} />
                <span className="sr-only">Average {average(r)}</span>
              </span>
            </div>
            <p className="mt-1.5 text-sm whitespace-pre-line text-gray-600">{r.comment}</p>
            {r.manager_name && <p className="mt-1 text-xs text-gray-400">— {r.manager_name}</p>}

            {checked.length > 0 && (
              <div className="mt-3 rounded-xl bg-gray-50 px-3 py-2.5">
                <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-gray-500">
                  <Icon icon={faFlagCheckered} className="text-[10px]" />
                  Goal check-in
                </p>
                <ul className="space-y-1.5">
                  {checked.map((g) => (
                    <GoalLine key={g.id} goal={g} />
                  ))}
                </ul>
              </div>
            )}
            {set.length > 0 && (
              <div className="mt-2 rounded-xl border border-dashed border-gray-200 px-3 py-2.5">
                <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-gray-500">
                  <Icon icon={faBullseye} className="text-[10px]" />
                  Goal set for {monthLabel(set[0].target_month)}
                </p>
                <ul className="space-y-1">
                  {set.map((g) => (
                    <li key={g.id} className="text-sm text-gray-700">
                      {g.text}
                      {g.measure && <span className="text-gray-400"> · {g.measure}</span>}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}

export function GoalLine({ goal: g }: { goal: Goal }) {
  const meta = GOAL_META[g.status];
  return (
    <li className="flex flex-col gap-1 text-sm text-gray-700 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
      <span className="min-w-0">
        {g.text}
        {g.measure && <span className="block text-xs text-gray-400">{g.measure}</span>}
      </span>
      <span className="shrink-0">
        <Badge tone={meta.tone} icon={meta.icon}>
          {meta.label}
        </Badge>
      </span>
    </li>
  );
}
