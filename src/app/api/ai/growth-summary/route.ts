import { requireUser } from "@/lib/server/auth";
import { aiFailure, generateJson, isObj, list, text } from "@/lib/server/ai";
import { employeeGoals } from "@/lib/server/goals";
import { json } from "@/lib/server/http";
import { employeeHistory } from "@/lib/server/reviews";
import type { GrowthSummary } from "@/lib/ai/growth";
import { growthSummary, latestChange, streaks, strongest, toWatch } from "@/lib/insights";
import { currentMonth, DIMENSIONS, monthLabel } from "@/lib/reviews";

const AREAS = DIMENSIONS.map((d) => d.label);

const SCHEMA = {
  type: "object",
  properties: {
    trend_sentence: { type: "string" },
    strengths: { type: "array", minItems: 1, maxItems: 2, items: { type: "string" } },
    focus_area: {
      type: "object",
      properties: { area: { type: "string", enum: AREAS }, why: { type: "string" } },
      required: ["area", "why"],
    },
    actions: { type: "array", minItems: 2, maxItems: 3, items: { type: "string" } },
  },
  required: ["trend_sentence", "strengths", "focus_area", "actions"],
};

const INSTRUCTIONS = `Write a short, personal growth summary for the employee in DATA, speaking to them as "you". Be encouraging but honest.
- facts and rule_based_summary were worked out by code from the same data. Start from them and don't contradict them.
- trend_sentence: one sentence on where they are heading, with one number from the data.
- strengths: 1-2 things going well, each one sentence, backed by scores or their manager's comments.
- focus_area: the one area to work on (usually facts.weakest_area_last_3 or a slipping area) and why, in one or two sentences.
- actions: 2-3 concrete things to try this month, each one sentence starting with a verb. Tie them to the focus area or to goals_this_month. Only suggest things a person in their role could do within a month.
Never compare them with colleagues. Never invent events, dates, customers or numbers.`;

export async function GET(req: Request) {
  const me = await requireUser(req);
  if (me instanceof Response) return me;

  const [reviews, goals] = await Promise.all([employeeHistory(me.id), employeeGoals(me.id)]);
  if (!reviews.length) return json({ summary: null });

  const thisMonth = currentMonth();
  const recent = reviews.slice(0, 6);
  const change = latestChange(reviews)!;
  const runs = streaks(reviews);
  const closed = goals.filter((g) => g.status !== "open");
  const count = (s: string) => closed.filter((g) => g.status === s).length;

  // only their own data; no ids, no colleagues
  const input = {
    first_name: me.name.split(" ")[0],
    department: me.department,
    reviews_so_far: reviews.length,
    recent_reviews: recent.map((r) => ({
      month: monthLabel(r.month),
      output_quality: r.output_quality,
      attendance: r.attendance,
      teamwork: r.teamwork,
      manager_comment: r.comment.slice(0, 500),
    })),
    facts: {
      latest_average: change.average.now,
      change_in_average: change.average.change,
      improving: runs.filter((s) => s.up >= 2).map((s) => `${s.label} up ${s.up} months in a row`),
      slipping: runs.filter((s) => s.down >= 2).map((s) => `${s.label} down ${s.down} months in a row`),
      strongest_area_last_3: strongest(reviews)?.label ?? null,
      weakest_area_last_3: toWatch(reviews)?.label ?? null,
      goals: { met: count("met"), partly: count("partly"), missed: count("missed") },
    },
    goals_this_month: goals.filter((g) => g.target_month === thisMonth && g.status === "open").map((g) => ({ goal: g.text, measure: g.measure })),
    rule_based_summary: growthSummary(reviews, goals),
  };

  try {
    const { data, at } = await generateJson<GrowthSummary>({
      feature: "growth-summary",
      instructions: INSTRUCTIONS,
      input,
      schema: SCHEMA,
      check: (v) => {
        if (!isObj(v) || !isObj(v.focus_area)) throw new Error("bad shape");
        const area = AREAS.find((a) => a.toLowerCase() === text((v.focus_area as Record<string, unknown>).area, 40).toLowerCase());
        const trend = text(v.trend_sentence, 300);
        const strengths = list(v.strengths).map((s) => text(s, 240)).filter(Boolean).slice(0, 2);
        const actions = list(v.actions).map((s) => text(s, 240)).filter(Boolean).slice(0, 3);
        if (!area || !trend || !strengths.length || actions.length < 2) throw new Error("missing parts");
        return { trend_sentence: trend, strengths, focus_area: { area, why: text((v.focus_area as Record<string, unknown>).why, 300) }, actions };
      },
    });
    return json({ summary: data, generated_at: at });
  } catch (err) {
    return aiFailure(err);
  }
}
