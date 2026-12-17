import { requireUser } from "@/lib/server/auth";
import { json } from "@/lib/server/http";
import { allReviews } from "@/lib/server/reviews";

export async function GET(req: Request) {
  const me = await requireUser(req, "manager");
  if (me instanceof Response) return me;
  return json({ reviews: await allReviews() });
}
