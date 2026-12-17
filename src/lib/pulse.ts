import { latestChange, streaks } from "./insights";
import { buildOverview, type OverviewGoal, type OverviewPerson, type OverviewReview } from "./overview";
import { average, DIMENSIONS, monthLabel } from "./reviews";

// The numbers behind Team pulse. Gemini only ever sees `input`; `keys` stays on
// the server so the reply can be mapped back to real people.

export type PulseReview = OverviewReview & { comment?: string };
export type PulseRef = { id: string; name: string; department: string; flag_type: OverviewPerson["flag_type"] };

const round = (n: number) => Math.round(n * 10) / 10;

export function pulseFacts(people: OverviewPerson[], reviews: PulseReview[], goals: OverviewGoal[], thisMonth: string) {
  const overview = buildOverview(people, reviews, goals, thisMonth);
  const sorted = [...people].sort((a, b) => a.name.localeCompare(b.name));
  const keys = new Map<string, PulseRef>();

  const facts = sorted.map((p, i) => {
    const key = `p${i + 1}`;
    keys.set(key, { id: p.id, name: p.name, department: p.department, flag_type: p.flag_type });
    const mine = reviews.filter((r) => r.employee_id === p.id).sort((a, b) => b.month.localeCompare(a.month));
    const closed = goals.filter((g) => g.employee_id === p.id && g.status !== "open");
    const count = (s: string) => closed.filter((g) => g.status === s).length;
    const change = latestChange(mine);
    const runs = streaks(mine);
    const latest = mine[0];
    return {
      key,
      first_name: p.name.split(" ")[0],
      department: p.department,
      current_flag: p.flag_type?.replace("_", " ") ?? null,
      reviewed_this_month: latest?.month === thisMonth,
      latest: latest
        ? {
            month: monthLabel(latest.month),
            output_quality: latest.output_quality,
            attendance: latest.attendance,
            teamwork: latest.teamwork,
            average: average(latest),
            change_in_average: change?.average.change ?? null,
            comment: (latest.comment ?? "").slice(0, 300),
          }
        : null,
      last_3_averages: mine.slice(0, 3).map((r) => average(r)),
      slipping: runs.filter((s) => s.down >= 2).map((s) => `${s.label} down ${s.down} months in a row`),
      improving: runs.filter((s) => s.up >= 2).map((s) => `${s.label} up ${s.up} months in a row`),
      goals: { met: count("met"), partly: count("partly"), missed: count("missed") },
    };
  });

  // the same rules the Overview uses, handed over as a starting point so the AI
  // doesn't have to rediscover the obvious (and can't quietly skip it)
  const keyOf = new Map([...keys.entries()].map(([k, v]) => [v.id, k]));
  const signals = {
    needs_a_look: overview.attention.filter((a) => keyOf.has(a.id)).map((a) => ({ key: keyOf.get(a.id), reasons: a.reasons.map((r) => r.label) })),
    improving: overview.shoutouts
      .filter((s) => keyOf.has(s.id) && (s.change ?? 0) > 0)
      .map((s) => ({ key: keyOf.get(s.id), change_in_average: s.change })),
  };

  const input = {
    this_month: monthLabel(thisMonth),
    rule_based_signals: signals,
    team: {
      people: people.length,
      reviewed_this_month: overview.month.reviewed,
      latest_averages: overview.team.now,
      weakest_area: overview.team.lowest?.label ?? null,
      departments: overview.departments.map((d) => ({ department: d.department, people: d.people, average: d.average, ...Object.fromEntries(DIMENSIONS.map((x) => [x.key, d[x.key]])) })),
    },
    people: facts,
  };

  return { input, keys, reviewedPeople: facts.filter((f) => f.latest).length, teamAverage: overview.team.now ? round(overview.team.now.average) : null };
}
