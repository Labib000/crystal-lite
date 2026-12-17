import { requireUser } from "@/lib/server/auth";
import { json } from "@/lib/server/http";

export async function GET(req: Request) {
  const me = await requireUser(req);
  if (me instanceof Response) return me;
  return json({ user: me });
}
