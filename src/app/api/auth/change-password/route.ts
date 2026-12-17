import { db } from "@/lib/server/db";
import { requireUser, signToken } from "@/lib/server/auth";
import { fail, json, readBody, str } from "@/lib/server/http";
import { passwordProblem } from "@/lib/password-rules";

export async function POST(req: Request) {
  const me = await requireUser(req);
  if (me instanceof Response) return me;

  const body = await readBody(req);
  const current = str(body.current_password);
  const next = str(body.new_password);
  const remember = body.remember_me === true;

  const problem = passwordProblem(next);
  if (problem) return fail(problem, 400);
  if (current === next) return fail("Pick a different password from your current one.", 400);

  const { data: ok, error } = await db().rpc("check_password", { p_id: me.id, p_password: current });
  if (error) throw error;
  if (!ok) return fail("Your current password isn't right.", 400);

  const { data: version, error: setError } = await db().rpc("set_password", {
    p_id: me.id,
    p_password: next,
  });
  if (setError) throw setError;

  // every older token is dead now, so hand this tab a fresh one
  const { token, expiresIn } = await signToken({ ...me, token_version: version }, remember);

  return json({ access_token: token, expires_in: expiresIn });
}
