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

  const existing = await getReview(employeeId, month);

  const { error: saveError } = await db()
    .from("reviews")
    .upsert({ employee_id: employeeId, month, ...scores, comment, manager_id: me.id }, { onConflict: "employee_id,month" });
  if (saveError) throw saveError;

  return json({ review: await getReview(employeeId, month), created: !existing }, existing ? 200 : 201);
}
