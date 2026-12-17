import { after } from "next/server";
import { db } from "@/lib/server/db";
import { sendResetEmail } from "@/lib/server/mail";
import { json, readBody, str } from "@/lib/server/http";
import { createResetLink } from "@/lib/server/resets";

// Same answer whether or not the account exists, so this can't be used
// to find out who works here.
const DONE = { message: "If that account exists, we've sent a reset link to its email." };

export async function POST(req: Request) {
  const body = await readBody(req);
  const login = str(body.login).trim().toLowerCase();
  if (!login) return json(DONE);

  const { data: user, error } = await db()
    .from("employees")
    .select("id, name, email, status")
    .eq(login.includes("@") ? "email" : "username", login)
    .maybeSingle();
  if (error) throw error;

  if (!user || user.status !== "active" || !user.email) return json(DONE);

  const link = await createResetLink(req, user.id);
  if (!link) return json(DONE);

  // send after responding so the timing doesn't give anything away
  after(async () => {
    try {
      await sendResetEmail(user.email, user.name, link);
    } catch (err) {
      console.error("couldn't send reset email", err);
    }
  });

  return json(DONE);
}
