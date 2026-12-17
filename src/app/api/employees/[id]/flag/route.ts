import { db } from "@/lib/server/db";
import { loadEmployee, managerAndTarget } from "@/lib/server/employees";
import { fail, json, readBody, str } from "@/lib/server/http";
import { isFlagType, NOTE_MAX } from "@/lib/team";

type Ctx = { params: Promise<{ id: string }> };

export async function PUT(req: Request, ctx: Ctx) {
  const found = await managerAndTarget(req, ctx);
  if (found instanceof Response) return found;
  const { me, target } = found;

  if (target.status !== "active") return fail("Restore them before adding a flag.", 400);

  const body = await readBody(req);
  if (!isFlagType(body.type)) return fail("Pick a flag type.", 400);
  const note = str(body.note).trim();
  if (note.length > NOTE_MAX) return fail(`Keep the note under ${NOTE_MAX} characters.`, 400);

  const { error } = await db()
    .from("employees")
    .update({ flag_type: body.type, flag_note: note || null, flagged_at: new Date().toISOString(), flagged_by: me.id })
    .eq("id", target.id);
  if (error) throw error;

  return json({ employee: await loadEmployee(target.id) });
}

export async function DELETE(req: Request, ctx: Ctx) {
  const found = await managerAndTarget(req, ctx);
  if (found instanceof Response) return found;

  const { error } = await db()
    .from("employees")
    .update({ flag_type: null, flag_note: null, flagged_at: null, flagged_by: null })
    .eq("id", found.target.id);
  if (error) throw error;

  return json({ employee: await loadEmployee(found.target.id) });
}
