import { requireUser } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { isUuid } from "@/lib/server/employees";
import { fail, json, readBody, str } from "@/lib/server/http";
import { getReview, monthEntries } from "@/lib/server/reviews";
import { currentMonth, isReviewableMonth, reviewProblems } from "@/lib/reviews";

export async function GET(req: Request) {
  const me = await requireUser(req, "manager");
  if (me instanceof Response) return me;

  const month = new URL(req.url).searchParams.get("month") ?? currentMonth();
  if (!isReviewableMonth(month)) return fail("Pick a month from the last 12.", 400);

  const entries = await monthEntries(month);
  return json({ month, entries, reviewed: entries.filter((e) => e.review).length, total: entries.length });
}

export async function PUT(req: Request) {
  const me = await requireUser(req, "manager");
  if (me instanceof Response) return me;

  const body = await readBody(req);
  const employeeId = str(body.employee_id);
  const month = str(body.month);
  const scores = {
    output_quality: body.output_quality as number,
    attendance: body.attendance as number,
    teamwork: body.teamwork as number,
  };
  const comment = str(body.comment).trim();

  if (!isUuid(employeeId)) return fail("We couldn't find that person.", 404);
  if (!isReviewableMonth(month)) return fail("Reviews can only be written for this month or the 11 before it.", 400);
  const problem = Object.values(reviewProblems({ ...scores, comment }))[0];
  if (problem) return fail(problem, 400);
  if (employeeId === me.id) return fail("You can't review yourself.", 400);

  const { data: person, error } = await db().from("employees").select("id, status").eq("id", employeeId).maybeSingle();
  if (error) throw error;
  if (!person) return fail("We couldn't find that person.", 404);
  if (person.status !== "active") return fail("Restore them before writing a review.", 400);

  const extras = readExtras(body);
  if (typeof extras === "string") return fail(extras, 400);

  const existing = await getReview(employeeId, month);
  // a save without AI keeps whatever AI notes were stored before
  let aiFlags: unknown = extras.aiFlags;
  if (body.ai_flags === undefined && existing) {
    const { data: kept } = await db().from("reviews").select("ai_flags").eq("id", existing.id).single();
    aiFlags = kept?.ai_flags ?? [];
  }

  const { error: saveError } = await db().rpc("save_review", {
    p_employee: employeeId,
    p_manager: me.id,
    p_month: month,
    p_q: scores.output_quality,
    p_a: scores.attendance,
    p_t: scores.teamwork,
    p_comment: comment,
    p_ai_flags: aiFlags,
    p_goal_updates: extras.goalUpdates,
    p_new_goals: extras.newGoals,
  });
  if (saveError) throw saveError;

  return json({ review: await getReview(employeeId, month), created: !existing }, existing ? 200 : 201);
}

const GOAL_STATUSES = ["open", "met", "partly", "missed"];

// optional extras from the review form: goal check-ins, next month's goals, and the AI notes shown at save time
function readExtras(body: Record<string, unknown>) {
  const asList = (v: unknown) => (v === undefined || v === null ? [] : Array.isArray(v) ? v : null);
  const updates = asList(body.goal_updates);
  const goals = asList(body.new_goals);
  const flags = asList(body.ai_flags);
  if (!updates || !goals || !flags) return "Something in the goals didn't look right. Please try again.";

  const goalUpdates = [];
  for (const u of updates) {
    const id = str(u?.id);
    const status = str(u?.status);
    if (!isUuid(id) || !GOAL_STATUSES.includes(status)) return "Pick met, partly, missed or still open for each goal.";
    goalUpdates.push({ id, status });
  }

  if (goals.length > 3) return "Up to 3 new goals at a time.";
  const newGoals = [];
  for (const g of goals) {
    const text = str(g?.text).trim();
    const measure = str(g?.measure).trim();
    if (text.length < 5 || text.length > 200) return "Each goal needs 5 to 200 characters.";
    if (measure.length > 200) return "Keep the measure under 200 characters.";
    newGoals.push({ text, measure, ai_suggested: g?.ai_suggested === true });
  }

  if (flags.length > 8) return "Too many AI notes.";
  const aiFlags = flags.map((f) => str(f).trim().slice(0, 300)).filter(Boolean);

  return { goalUpdates, newGoals, aiFlags };
}
