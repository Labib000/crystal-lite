import { db } from "@/lib/server/db";
import { loadEmployee, managerAndTarget } from "@/lib/server/employees";
import { json } from "@/lib/server/http";

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const found = await managerAndTarget(req, ctx);
  if (found instanceof Response) return found;

  const { error } = await db()
    .from("employees")
    .update({ failed_attempts: 0, locked_until: null })
    .eq("id", found.target.id);
  if (error) throw error;

  return json({ employee: await loadEmployee(found.target.id) });
}
