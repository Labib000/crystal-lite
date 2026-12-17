import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { db } from "./db";

const MAX_PER_HOUR = 3;

export function sha256(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

// never build the link from the Host header in production - it can be spoofed
export function baseUrl(req: Request) {
  const fromEnv = process.env.APP_URL?.replace(/\/+$/, "");
  if (fromEnv) return fromEnv;
  if (process.env.NODE_ENV !== "production") return new URL(req.url).origin;
  throw new Error("APP_URL is not set");
}

// Returns null when they've had too many links this hour.
export async function createResetLink(req: Request, employeeId: string) {
  const hourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { count } = await db()
    .from("password_resets")
    .select("id", { count: "exact" })
    .eq("employee_id", employeeId)
    .gte("created_at", hourAgo);
  if ((count ?? 0) >= MAX_PER_HOUR) return null;

  // only the newest link should work
  await db()
    .from("password_resets")
    .update({ used_at: new Date().toISOString() })
    .eq("employee_id", employeeId)
    .is("used_at", null);

  const token = randomBytes(32).toString("base64url");
  const { error } = await db().from("password_resets").insert({ employee_id: employeeId, token_hash: sha256(token) });
  if (error) throw error;

  return `${baseUrl(req)}/reset-password?token=${token}`;
}
