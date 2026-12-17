import type { GoalStatus } from "./goals";
import { streaks } from "./insights";
import { average, DIMENSIONS, shiftMonth, type Dimension, type Scores } from "./reviews";
import type { FlagType } from "./team";

// Everything on the manager's overview, worked out from plain rows so it's easy to test.
// Team numbers use each person's latest review, so they always describe the whole team.

export type OverviewPerson = { id: string; name: string; department: string; flag_type: FlagType | null };
export type OverviewReview = Scores & { employee_id: string; month: string };
export type OverviewGoal = { id: string; employee_id: string; text: string; measure: string | null; status: GoalStatus; target_month: string };

export type AreaAverages = Record<Dimension, number> & { average: number };
export type Reason = { kind: "drop" | "low" | "slipping" | "goals" | "flag"; label: string };
export type PersonRef = { id: string; name: string; department: string; latest: number | null };

export type Overview = {
  month: { month: string; reviewed: number; total: number; nextPending: { id: string; name: string } | null };
  team: { now: AreaAverages | null; change: number | null; basedOn: number; lowest: { key: Dimension; label: string; value: number } | null };
  trend: (AreaAverages & { month: string; people: number })[];
  departments: (AreaAverages & { department: string; people: number })[];
  attention: (PersonRef & { reasons: Reason[] })[];
  shoutouts: (PersonRef & { change: number | null; topPerformer: boolean })[];
  flags: Partial<Record<FlagType, number>>;
  goals: { open: (OverviewGoal & { name: string })[]; met: number; partly: number; missed: number };
};

const round = (n: number) => Math.round(n * 10) / 10;

function averages(list: Scores[]): AreaAverages | null {
  if (!list.length) return null;
  const mean = (k: Dimension) => round(list.reduce((s, r) => s + r[k], 0) / list.length);
  return {
    output_quality: mean("output_quality"),
    attendance: mean("attendance"),
    teamwork: mean("teamwork"),
    average: round(list.reduce((s, r) => s + average(r), 0) / list.length),
  };
}

export function buildOverview(people: OverviewPerson[], reviews: OverviewReview[], goals: OverviewGoal[], thisMonth: string): Overview {
  const ids = new Set(people.map((p) => p.id));
  const mine = new Map<string, OverviewReview[]>();
  for (const r of [...reviews].sort((a, b) => b.month.localeCompare(a.month))) {
    if (!ids.has(r.employee_id)) continue; // archived people don't count
    mine.set(r.employee_id, [...(mine.get(r.employee_id) ?? []), r]);
  }
  const latestOf = (id: string) => mine.get(id)?.[0];
  const previousOf = (id: string) => mine.get(id)?.[1];

  // this month's progress
  const sorted = [...people].sort((a, b) => a.name.localeCompare(b.name));
  const reviewedNow = sorted.filter((p) => latestOf(p.id)?.month === thisMonth);
  const pending = sorted.find((p) => latestOf(p.id)?.month !== thisMonth);

  // team, from everyone's latest review
  const latest = people.map((p) => latestOf(p.id)).filter((r): r is OverviewReview => !!r);
  const now = averages(latest);
  const lowest = now
    ? DIMENSIONS.map((d) => ({ key: d.key, label: d.label, value: now[d.key] })).sort((a, b) => a.value - b.value)[0]
    : null;

  // monthly trend, only months where at least half the team was reviewed
  const trend: Overview["trend"] = [];
  for (let i = 5; i >= 0; i--) {
    const m = shiftMonth(thisMonth, -i);
    const list = reviews.filter((r) => r.month === m && ids.has(r.employee_id));
    const avg = averages(list);
    if (avg && list.length >= people.length / 2) trend.push({ month: m, people: list.length, ...avg });
  }

  const departments = [...new Set(people.map((p) => p.department))]
    .map((department) => {
      const team = people.filter((p) => p.department === department);
      const avg = averages(team.map((p) => latestOf(p.id)).filter((r): r is OverviewReview => !!r));
      return avg ? { department, people: team.length, ...avg } : null;
    })
    .filter((d): d is NonNullable<typeof d> => !!d)
    .sort((a, b) => b.average - a.average);

  const ref = (p: OverviewPerson): PersonRef => {
    const l = latestOf(p.id);
    return { id: p.id, name: p.name, department: p.department, latest: l ? average(l) : null };
  };
  const changeOf = (id: string) => {
    const l = latestOf(id);
    const prev = previousOf(id);
    return l && prev ? round(average(l) - average(prev)) : null;
  };

  // average of each person's own change, for those with two reviews
  const teamChange = () => {
    const changes = people.map((p) => changeOf(p.id)).filter((c): c is number => c !== null);
    return changes.length ? round(changes.reduce((a, b) => a + b, 0) / changes.length) : null;
  };

  const attention = people
    .map((p) => {
      const reasons: Reason[] = [];
      const l = latestOf(p.id);
      const change = changeOf(p.id);
      if (change !== null && change <= -0.5) reasons.push({ kind: "drop", label: `Down ${Math.abs(change).toFixed(1)}` });
      if (l) {
        for (const d of DIMENSIONS) if (l[d.key] <= 2) reasons.push({ kind: "low", label: `${d.label} ${l[d.key]}` });
      }
      for (const s of streaks(mine.get(p.id) ?? [])) {
        if (s.down >= 2) reasons.push({ kind: "slipping", label: `${s.label} slipping ${s.down} months` });
      }
      const closed = goals
        .filter((g) => g.employee_id === p.id && g.status !== "open")
        .sort((a, b) => b.target_month.localeCompare(a.target_month))
        .slice(0, 2);
      if (closed.length === 2 && closed.every((g) => g.status === "missed")) reasons.push({ kind: "goals", label: "Missed last 2 goals" });
      if (p.flag_type === "needs_attention") reasons.push({ kind: "flag", label: "Flagged: needs attention" });
      if (p.flag_type === "probation") reasons.push({ kind: "flag", label: "On probation" });
      return { ...ref(p), reasons };
    })
    .filter((p) => p.reasons.length)
    .sort((a, b) => b.reasons.length - a.reasons.length || (a.latest ?? 5) - (b.latest ?? 5));

  const improvers = people
    .map((p) => ({ ...ref(p), change: changeOf(p.id), topPerformer: p.flag_type === "top_performer" }))
    .filter((p) => p.change !== null && p.change > 0)
    .sort((a, b) => b.change! - a.change!)
    .slice(0, 3);
  const stars = people
    .filter((p) => p.flag_type === "top_performer" && !improvers.some((i) => i.id === p.id))
    .map((p) => ({ ...ref(p), change: changeOf(p.id), topPerformer: true }));

  const flags: Overview["flags"] = {};
  for (const p of people) if (p.flag_type) flags[p.flag_type] = (flags[p.flag_type] ?? 0) + 1;

  const names = new Map(people.map((p) => [p.id, p.name]));
  const teamGoals = goals.filter((g) => ids.has(g.employee_id));
  const count = (s: GoalStatus) => teamGoals.filter((g) => g.status === s).length;

  return {
    month: { month: thisMonth, reviewed: reviewedNow.length, total: people.length, nextPending: pending ? { id: pending.id, name: pending.name } : null },
    team: { now, change: teamChange(), basedOn: latest.length, lowest },
    trend,
    departments,
    attention,
    shoutouts: [...improvers, ...stars],
    flags,
    goals: {
      open: teamGoals
        .filter((g) => g.status === "open" && g.target_month === thisMonth)
        .map((g) => ({ ...g, name: names.get(g.employee_id) ?? "" }))
        .sort((a, b) => a.name.localeCompare(b.name)),
      met: count("met"),
      partly: count("partly"),
      missed: count("missed"),
    },
  };
}
