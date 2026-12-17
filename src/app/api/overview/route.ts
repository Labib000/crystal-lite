import { requireUser } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { json } from "@/lib/server/http";
import { buildOverview, type OverviewGoal, type OverviewPerson, type OverviewReview } from "@/lib/overview";
import { currentMonth } from "@/lib/reviews";

// the whole dashboard in one request; the maths lives in buildOverview
export async function GET(req: Request) {
  const me = await requireUser(req, "manager");
  if (me instanceof Response) return me;

  const [people, reviews, goals] = await Promise.all([
    db().from("employees").select("id, name, department, flag_type").eq("status", "active").eq("role", "employee").returns<OverviewPerson[]>(),
    db().from("reviews").select("employee_id, month, output_quality, attendance, teamwork").returns<OverviewReview[]>(),
    db().from("goals").select("id, employee_id, text, measure, status, target_month").returns<OverviewGoal[]>(),
  ]);
  for (const r of [people, reviews, goals]) if (r.error) throw r.error;

  return json(buildOverview(people.data!, reviews.data!, goals.data!, currentMonth()));
}
