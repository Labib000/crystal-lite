import { requireUser } from "@/lib/server/auth";
import { allGoals } from "@/lib/server/goals";
import { json } from "@/lib/server/http";

export async function GET(req: Request) {
  const me = await requireUser(req, "manager");
  if (me instanceof Response) return me;
  return json({ goals: await allGoals() });
}
