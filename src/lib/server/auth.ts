import "server-only";
import { SignJWT, jwtVerify } from "jose";
import { db } from "./db";
import { fail } from "./http";

export type Role = "manager" | "employee";

export type CurrentUser = {
  id: string;
  name: string;
  role: Role;
  department: string;
  email: string | null;
  must_change_password: boolean;
};

const ISSUER = "crystal-people";
const AUDIENCE = "crystal-people-web";
const SHORT_SESSION = 60 * 60 * 12;
const LONG_SESSION = 60 * 60 * 24 * 7;

function secret() {
  const raw = process.env.APP_JWT_SECRET;
  if (!raw || raw.length < 32) {
    throw new Error("APP_JWT_SECRET is missing or too short (needs 32+ chars)");
  }
  return new TextEncoder().encode(raw);
}

export async function signToken(
  user: { id: string; name: string; role: Role; token_version: number },
  remember: boolean,
) {
  const expiresIn = remember ? LONG_SESSION : SHORT_SESSION;
  const token = await new SignJWT({ role: user.role, name: user.name, ver: user.token_version })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(`${expiresIn}s`)
    .sign(secret());

  return { token, expiresIn };
}

// Returns the user, or a Response the route should send straight back.
export async function requireUser(req: Request, role?: Role): Promise<CurrentUser | Response> {
  const header = req.headers.get("authorization") ?? "";
  const [scheme, token] = header.split(" ");
  if (scheme !== "Bearer" || !token) return fail("Please sign in.", 401);

  let sub: string | undefined;
  let ver: unknown;
  try {
    const { payload } = await jwtVerify(token, secret(), {
      algorithms: ["HS256"],
      issuer: ISSUER,
      audience: AUDIENCE,
    });
    sub = payload.sub;
    ver = payload.ver;
  } catch {
    return fail("Your session has expired. Please sign in again.", 401);
  }

  const { data: user, error } = await db()
    .from("employees")
    .select("id, name, role, department, email, status, token_version, must_change_password")
    .eq("id", sub)
    .maybeSingle();

  if (error) throw error;

  // archived, deleted, or the password changed since this token was issued
  if (!user || user.status !== "active" || user.token_version !== ver) {
    return fail("Your session has expired. Please sign in again.", 401);
  }

  if (role && user.role !== role) return fail("You don't have access to that.", 403);

  return {
    id: user.id,
    name: user.name,
    role: user.role,
    department: user.department,
    email: user.email,
    must_change_password: user.must_change_password,
  };
}
