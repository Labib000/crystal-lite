import "server-only";
import { db } from "./db";
import type { MonthEntry, Review, ReviewRow } from "@/lib/reviews";

const COLUMNS = "id, employee_id, manager_id, month, output_quality, attendance, teamwork, comment, created_at, updated_at";

type Row = Omit<Review, "manager_name"> & { manager_id: string | null };

// reviews point at employees twice (who it's about, who wrote it), so names are looked up separately
async function namesFor(ids: (string | null)[]) {
  const unique = [...new Set(ids.filter((v): v is string => !!v))];
  const names = new Map<string, string>();
  if (!unique.length) return names;
  const { data, error } = await db().from("employees").select("id, name").in("id", unique);
  if (error) throw error;
  data.forEach((e) => names.set(e.id, e.name));
  return names;
}

function toReview(row: Row, names: Map<string, string>): Review {
  const { manager_id, ...rest } = row;
  return { ...rest, manager_name: manager_id ? (names.get(manager_id) ?? null) : null };
}

export async function getReview(employeeId: string, month: string) {
  const { data, error } = await db()
    .from("reviews")
    .select(COLUMNS)
    .eq("employee_id", employeeId)
    .eq("month", month)
    .maybeSingle<Row>();
  if (error) throw error;
  if (!data) return null;
  return toReview(data, await namesFor([data.manager_id]));
}

// every active employee, with their review for the month if there is one.
// both queries go out together; the full employee list doubles as the manager name lookup
export async function monthEntries(month: string): Promise<MonthEntry[]> {
  const [{ data: everyone, error }, { data: reviews, error: reviewError }] = await Promise.all([
    db().from("employees").select("id, name, username, department, status, role").order("name"),
    db().from("reviews").select(COLUMNS).eq("month", month).returns<Row[]>(),
  ]);
  if (error) throw error;
  if (reviewError) throw reviewError;

  const names = new Map(everyone.map((e) => [e.id, e.name]));
  const byPerson = new Map(reviews.map((r) => [r.employee_id, toReview(r, names)]));
  return everyone
    .filter((e) => e.status === "active" && e.role === "employee")
    .map(({ id, name, username, department }) => ({ employee: { id, name, username, department }, review: byPerson.get(id) ?? null }));
}

export async function employeeHistory(employeeId: string) {
  const { data, error } = await db()
    .from("reviews")
    .select(COLUMNS)
    .eq("employee_id", employeeId)
    .order("month", { ascending: false })
    .returns<Row[]>();
  if (error) throw error;
  const names = await namesFor(data.map((r) => r.manager_id));
  return data.map((r) => toReview(r, names));
}

export async function allReviews(): Promise<ReviewRow[]> {
  const [{ data: reviews, error }, { data: people, error: peopleError }] = await Promise.all([
    db().from("reviews").select(COLUMNS).order("month", { ascending: false }).returns<Row[]>(),
    db().from("employees").select("id, name, department, status"),
  ]);
  if (error) throw error;
  if (peopleError) throw peopleError;

  const byId = new Map(people.map((p) => [p.id, p]));
  const names = new Map(people.map((p) => [p.id, p.name]));
  return reviews
    .map((r) => {
      const who = byId.get(r.employee_id);
      return who
        ? { ...toReview(r, names), employee_name: who.name, department: who.department, employee_status: who.status }
        : null;
    })
    .filter((r): r is ReviewRow => !!r)
    .sort((a, b) => b.month.localeCompare(a.month) || a.employee_name.localeCompare(b.employee_name));
}
