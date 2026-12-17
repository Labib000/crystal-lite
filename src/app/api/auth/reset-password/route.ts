import { db } from "@/lib/server/db";
import { fail, json, readBody, str } from "@/lib/server/http";
import { passwordProblem } from "@/lib/password-rules";
import { sha256 } from "@/lib/server/resets";

const EXPIRED = "This reset link has expired or was already used. Ask for a new one.";

export async function POST(req: Request) {
  const body = await readBody(req);
  const token = str(body.token);
  const next = str(body.new_password);

  if (!token) return fail(EXPIRED, 400);

  const problem = passwordProblem(next);
  if (problem) return fail(problem, 400);

  const now = new Date().toISOString();
  const tokenHash = sha256(token);

  // mark it used in the same statement that checks it, so a link can't be used twice
  const { data: reset, error } = await db()
    .from("password_resets")
    .update({ used_at: now })
    .eq("token_hash", tokenHash)
    .is("used_at", null)
    .gt("expires_at", now)
    .select("employee_id")
    .maybeSingle();
  if (error) throw error;
  if (!reset) return fail(EXPIRED, 400);

  const { error: setError } = await db().rpc("set_password", {
    p_id: reset.employee_id,
    p_password: next,
  });
  if (setError) throw setError;

  return json({ message: "Password updated. You can sign in now." });
}
