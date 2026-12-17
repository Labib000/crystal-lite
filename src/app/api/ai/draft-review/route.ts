import { requireUser } from "@/lib/server/auth";
import { aiFailure, generateJson, isObj, list, text } from "@/lib/server/ai";
import { db } from "@/lib/server/db";
import { isUuid } from "@/lib/server/employees";
import { fail, json, readBody, str } from "@/lib/server/http";
import { employeeHistory } from "@/lib/server/reviews";
import type { DraftResult } from "@/lib/ai/draft";
import type { GoalStatus } from "@/lib/goals";
import { latestChange, streaks, toWatch } from "@/lib/insights";
import { DIMENSIONS, isReviewableMonth, monthLabel, type Scores } from "@/lib/reviews";

const STATUSES: GoalStatus[] = ["met", "partly", "missed", "open"];

const SCHEMA = {
  type: "object",
  properties: {
    draft_comment: { type: "string", description: "The review comment, 60-160 words, written to the employee as 'you'." },
    warnings: { type: "array", maxItems: 4, items: { type: "string" } },
    goal_checks: {
      type: "array",
      items: {
        type: "object",
        properties: {
          goal_key: { type: "string" },
          suggested_status: { type: "string", enum: STATUSES },
          evidence: { type: "string" },
        },
        required: ["goal_key", "suggested_status", "evidence"],
      },
    },
    suggested_goals: {
      type: "array",
      maxItems: 2,
      items: { type: "object", properties: { text: { type: "string" }, measure: { type: "string" } }, required: ["text", "measure"] },
    },
  },
  required: ["draft_comment", "warnings", "goal_checks", "suggested_goals"],
};

const INSTRUCTIONS = `Draft this month's review for the employee in DATA, in the manager's voice, written to the employee ("you").
- draft_comment: 60-160 words. Start with what went well, then what needs work, then one clear next step. It must agree with this month's scores and reflect the manager's notes. Mention the trend facts when they matter. Don't list the numbers back.
- warnings: short notes for the manager only, when something needs a second look. For example a score that doesn't match the notes, an area that facts.slipping shows falling 2+ months, or a score that moved 2+ points since last month with nothing in the notes explaining it. Empty list if nothing stands out. Never warn just because the notes are short.
- goal_checks: one entry for every goal in goals_this_month, using its key. Suggest met, partly, missed or open from the notes and scores, with one sentence of evidence. If nothing in the data speaks to a goal, say so in the evidence and lean on the related score.
- suggested_goals: 1-2 goals for next month aimed at the weakest or falling area. Each is specific and doable in one month, with a measure that makes "done" obvious. Don't repeat an existing goal.`;

export async function POST(req: Request) {
  const me = await requireUser(req, "manager");
  if (me instanceof Response) return me;

  const body = await readBody(req);
  const employeeId = str(body.employee_id);
  const month = str(body.month);
  const notes = str(body.notes).trim().slice(0, 1500);
  const raw = isObj(body.scores) ? body.scores : {};
  const scores = Object.fromEntries(DIMENSIONS.map((d) => [d.key, raw[d.key]])) as Scores;

  if (!isUuid(employeeId)) return fail("We couldn't find that person.", 404);
  if (!isReviewableMonth(month)) return fail("Pick a month from the last 12.", 400);
  if (DIMENSIONS.some((d) => !Number.isInteger(scores[d.key]) || scores[d.key] < 1 || scores[d.key] > 5)) {
    return fail("Pick all three scores first.", 400);
  }
  if (employeeId === me.id) return fail("You can't review yourself.", 400);

  const { data: person, error } = await db().from("employees").select("name, department, status").eq("id", employeeId).maybeSingle();
  if (error) throw error;
  if (!person) return fail("We couldn't find that person.", 404);
  if (person.status !== "active") return fail("Restore them before writing a review.", 400);

  const history = (await employeeHistory(employeeId)).filter((r) => r.month < month).slice(0, 6);
  const { data: goals, error: goalError } = await db()
    .from("goals")
    .select("id, text, measure, status")
    .eq("employee_id", employeeId)
    .eq("target_month", month)
    .order("created_at");
  if (goalError) throw goalError;

  // the numbers are worked out here; Gemini only puts them into words
  const withThisMonth = [{ month, ...scores }, ...history];
  const change = latestChange(withThisMonth);
  const keys = new Map(goals.map((g, i) => [`g${i + 1}`, g.id]));
  const input = {
    employee: { first_name: person.name.split(" ")[0], department: person.department },
    month: monthLabel(month),
    this_month_scores: scores,
    manager_notes: notes || "(no notes)",
    facts: {
      change_since_last_review: change && history.length ? Object.fromEntries(DIMENSIONS.map((d) => [d.key, change[d.key].change])) : "first review",
      slipping: streaks(withThisMonth).filter((s) => s.down >= 2).map((s) => `${s.label} down ${s.down} months in a row`),
      improving: streaks(withThisMonth).filter((s) => s.up >= 2).map((s) => `${s.label} up ${s.up} months in a row`),
      weakest_area_last_3: toWatch(withThisMonth)?.label ?? null,
    },
    past_reviews: history.map((r) => ({ month: monthLabel(r.month), scores: { output_quality: r.output_quality, attendance: r.attendance, teamwork: r.teamwork }, comment: r.comment })),
    goals_this_month: goals.map((g, i) => ({ key: `g${i + 1}`, goal: g.text, measure: g.measure, current_status: g.status })),
  };

  try {
    const { data } = await generateJson<DraftResult>({
      feature: "draft-review",
      instructions: INSTRUCTIONS,
      input,
      schema: SCHEMA,
      force: body.again === true,
      check: (v) => {
        if (!isObj(v)) throw new Error("not an object");
        const draft = text(v.draft_comment, 2000);
        if (draft.length < 20) throw new Error("draft too short");
        return {
          draft_comment: draft,
          warnings: list(v.warnings).map((w) => text(w, 300)).filter(Boolean).slice(0, 4),
          // only goals we actually sent, each once
          goal_checks: list(v.goal_checks)
            .filter(isObj)
            .map((g) => ({ goal_id: keys.get(text(g.goal_key, 10)) ?? "", status: g.suggested_status as GoalStatus, evidence: text(g.evidence, 300) }))
            .filter((g, i, all) => g.goal_id && STATUSES.includes(g.status) && all.findIndex((x) => x.goal_id === g.goal_id) === i),
          suggested_goals: list(v.suggested_goals)
            .filter(isObj)
            .map((g) => ({ text: text(g.text, 200), measure: text(g.measure, 200) }))
            .filter((g) => g.text.length >= 5)
            .slice(0, 2),
        };
      },
    });
    return json(data);
  } catch (err) {
    return aiFailure(err);
  }
}
