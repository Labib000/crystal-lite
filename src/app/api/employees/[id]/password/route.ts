import { db } from "@/lib/server/db";
import { managerAndTarget, tempPassword } from "@/lib/server/employees";
import { fail, json, readBody, str } from "@/lib/server/http";
import { sendResetEmail } from "@/lib/server/mail";
import { createResetLink } from "@/lib/server/resets";

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const found = await managerAndTarget(req, ctx);
  if (found instanceof Response) return found;
  const { target } = found;

  if (target.status !== "active") return fail("Restore them before resetting their password.", 400);

  const mode = str((await readBody(req)).mode);

  if (mode === "temporary") {
    const password = tempPassword();
    // also clears the lockout and signs out their old sessions
    const { error } = await db().rpc("set_password", { p_id: target.id, p_password: password, p_must_change: true });
    if (error) throw error;
    return json({ temp_password: password });
  }

  if (mode === "email") {
    if (!target.email) return fail("They don't have an email on file. Use a temporary password instead.", 400);

    const link = await createResetLink(req, target.id);
    if (!link) return fail("We've already sent them 3 links this hour. Try a temporary password instead.", 429);

    // unlike Forgot password, the manager should hear about it if mail is broken
    try {
      await sendResetEmail(target.email, target.name, link);
    } catch (err) {
      console.error("couldn't send reset email", err);
      return fail("The email couldn't be sent. Check the SMTP settings, or use a temporary password.", 502);
    }

    await db().from("employees").update({ failed_attempts: 0, locked_until: null }).eq("id", target.id);
    return json({ sent_to: target.email });
  }

  return fail("Choose how to reset the password.", 400);
}
