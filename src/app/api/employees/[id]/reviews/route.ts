import { requireUser } from "@/lib/server/auth";
import { isUuid, loadEmployee } from "@/lib/server/employees";
import { fail, json } from "@/lib/server/http";
import { employeeHistory } from "@/lib/server/reviews";

// the manager can read anyone's reviews; an employee only their own
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const me = await requireUser(req);
  if (me instanceof Response) return me;

  const { id } = await ctx.params;
  if (!isUuid(id)) return fail("We couldn't find that person.", 404);
  if (me.role !== "manager" && me.id !== id) return fail("You don't have access to that.", 403);

  const employee = await loadEmployee(id);
  if (!employee) return fail("We couldn't find that person.", 404);

  return json({
    employee: { id: employee.id, name: employee.name, username: employee.username, department: employee.department, status: employee.status, role: employee.role },
    reviews: await employeeHistory(id),
  });
}
