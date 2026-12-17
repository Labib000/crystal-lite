import { db } from "@/lib/server/db";
import { conflictMessage, loadEmployee, managerAndTarget, readEmployeeInput } from "@/lib/server/employees";
import { fail, json, readBody, str } from "@/lib/server/http";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: Request, ctx: Ctx) {
  const found = await managerAndTarget(req, ctx);
  if (found instanceof Response) return found;
  return json({ employee: found.target });
}

export async function PATCH(req: Request, ctx: Ctx) {
  const found = await managerAndTarget(req, ctx);
  if (found instanceof Response) return found;
  const { me, target } = found;

  const { input, problem } = readEmployeeInput(await readBody(req));
  if (problem) return problem;

  if (target.id === me.id && input.role !== "manager") {
    return fail("You can't remove your own manager access.", 400);
  }

  const roleChanged = input.role !== target.role;
  const { data: current } = await db().from("employees").select("token_version").eq("id", target.id).single();

  const { error } = await db()
    .from("employees")
    .update({
      name: input.name,
      username: input.username,
      email: input.email || null,
      department: input.department,
      role: input.role,
      // the role is baked into their token, so make them sign in again
      ...(roleChanged && current ? { token_version: current.token_version + 1 } : {}),
    })
    .eq("id", target.id);
  if (error) {
    const conflict = conflictMessage(error);
    if (conflict) return conflict;
    throw error;
  }

  return json({ employee: await loadEmployee(target.id) });
}

export async function DELETE(req: Request, ctx: Ctx) {
  const found = await managerAndTarget(req, ctx);
  if (found instanceof Response) return found;
  const { me, target } = found;

  if (target.id === me.id) return fail("You can't delete your own account.", 400);

  const body = await req.json().catch(() => ({}));
  if (str(body?.confirm_name).trim() !== target.name) {
    return fail("Type their name exactly as shown to confirm.", 400);
  }

  // reviews and goals go with them (on delete cascade)
  const { error } = await db().from("employees").delete().eq("id", target.id);
  if (error) throw error;
  return json({ ok: true });
}
