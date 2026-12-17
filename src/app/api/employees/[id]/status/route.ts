import { db } from "@/lib/server/db";
import { loadEmployee, managerAndTarget } from "@/lib/server/employees";
import { fail, json, readBody, str } from "@/lib/server/http";

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const found = await managerAndTarget(req, ctx);
  if (found instanceof Response) return found;
  const { me, target } = found;

  const status = str((await readBody(req)).status);
  if (status !== "active" && status !== "archived") return fail("Unknown status.", 400);
  if (status === target.status) return json({ employee: target });

  if (status === "archived") {
    if (target.id === me.id) return fail("You can't archive your own account.", 400);

    const { data: current } = await db().from("employees").select("token_version").eq("id", target.id).single();
    const { error } = await db()
      .from("employees")
      .update({
        status,
        archived_at: new Date().toISOString(),
        // signs them out everywhere straight away
        token_version: (current?.token_version ?? 0) + 1,
        flag_type: null,
        flag_note: null,
        flagged_at: null,
        flagged_by: null,
      })
      .eq("id", target.id);
    if (error) throw error;
  } else {
    const { error } = await db().from("employees").update({ status, archived_at: null }).eq("id", target.id);
    if (error) throw error;
  }

  return json({ employee: await loadEmployee(target.id) });
}
