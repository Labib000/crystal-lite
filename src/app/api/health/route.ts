import { db } from "@/lib/server/db";

export async function GET() {
  try {
    // not a HEAD request - those swallow the error body
    const { count, error } = await db()
      .from("employees")
      .select("id", { count: "exact" })
      .limit(1);

    if (error) throw error;
    return Response.json({ ok: true, employees: count });
  } catch (err) {
    console.error("health check failed", err);
    return Response.json({ ok: false }, { status: 500 });
  }
}
