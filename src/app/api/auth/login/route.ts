import { db } from "@/lib/server/db";
import { signToken } from "@/lib/server/auth";
import { fail, json, readBody, str } from "@/lib/server/http";

export async function POST(req: Request) {
  const body = await readBody(req);
  const login = str(body.login).trim();
  const password = str(body.password);
  const remember = body.remember_me === true;

  if (!login || !password) return fail("Enter your username and password.", 400);

  const { data, error } = await db().rpc("verify_login", { p_login: login, p_password: password });
  if (error) throw error;

  const row = data?.[0];
  if (row?.result === "locked") {
    return fail("Too many wrong attempts. Try again in 5 minutes.", 423);
  }
  if (row?.result !== "ok") return fail("Wrong username or password.", 401);

  const { token, expiresIn } = await signToken(row, remember);

  return json({
    access_token: token,
    token_type: "Bearer",
    expires_in: expiresIn,
    role: row.role,
    user: { id: row.id, name: row.name },
    must_change_password: row.must_change_password,
  });
}
