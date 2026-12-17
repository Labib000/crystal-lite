import { requireUser } from "@/lib/server/auth";
import { isUuid, loadEmployee } from "@/lib/server/employees";
import { employeeGoals } from "@/lib/server/goals";
import { fail, json } from "@/lib/server/http";

// same rule as reviews: the manager sees anyone's, an employee only their own
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const me = await requireUser(req);
  if (me instanceof Response) return me;

  const { id } = await ctx.params;
  if (!isUuid(id)) return fail("We couldn't find that person.", 404);
  if (me.role !== "manager" && me.id !== id) return fail("You don't have access to that.", 403);
  if (!(await loadEmployee(id))) return fail("We couldn't find that person.", 404);

  return json({ goals: await employeeGoals(id) });
}
