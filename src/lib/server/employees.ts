import "server-only";
import { randomInt } from "node:crypto";
import { requireUser } from "./auth";
import { db } from "./db";
import { fail, str } from "./http";
import { currentMonth, employeeProblems, type Employee, type EmployeeInput } from "@/lib/team";

const COLUMNS =
  "id, name, username, email, role, department, status, archived_at, flag_type, flag_note, flagged_at, flagged_by, locked_until, must_change_password, password_changed_at, created_at";

type Row = {
  id: string;
  name: string;
  username: string;
  email: string | null;
  role: Employee["role"];
  department: string;
  status: Employee["status"];
  archived_at: string | null;
  flag_type: Employee["flag_type"];
  flag_note: string | null;
  flagged_at: string | null;
  flagged_by: string | null;
  locked_until: string | null;
  must_change_password: boolean;
  password_changed_at: string | null;
  created_at: string;
};

type ReviewRow = { employee_id: string; month: string; output_quality: number; attendance: number; teamwork: number };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string) {
  return UUID.test(value);
}

// Loads people plus their review stats. 20-odd people, so doing the maths in JS is fine.
export async function loadEmployees(filter: { status?: Employee["status"]; id?: string }) {
  let query = db().from("employees").select(COLUMNS).order("name");
  if (filter.status) query = query.eq("status", filter.status);
  if (filter.id) query = query.eq("id", filter.id);
  const { data: rows, error } = await query.returns<Row[]>();
  if (error) throw error;
  if (!rows.length) return [];

  const ids = rows.map((r) => r.id);
  const { data: reviews, error: reviewError } = await db()
    .from("reviews")
    .select("employee_id, month, output_quality, attendance, teamwork")
    .in("employee_id", ids)
    .order("month", { ascending: false })
    .returns<ReviewRow[]>();
  if (reviewError) throw reviewError;

  // names for "flagged by" - may point at someone outside this filter
  const flaggerIds = [...new Set(rows.map((r) => r.flagged_by).filter((v): v is string => !!v))];
  const flaggers = new Map<string, string>();
  if (flaggerIds.length) {
    const { data } = await db().from("employees").select("id, name").in("id", flaggerIds);
    data?.forEach((f) => flaggers.set(f.id, f.name));
  }

  const byPerson = new Map<string, ReviewRow[]>();
  for (const r of reviews) {
    const list = byPerson.get(r.employee_id) ?? [];
    list.push(r);
    byPerson.set(r.employee_id, list);
  }

  const thisMonth = currentMonth();
  const avg = (r?: ReviewRow) =>
    r ? Math.round(((r.output_quality + r.attendance + r.teamwork) / 3) * 10) / 10 : null;

  return rows.map((row): Employee => {
    const mine = byPerson.get(row.id) ?? [];
    const { flagged_by, locked_until, ...rest } = row;
    return {
      ...rest,
      flagged_by_name: flagged_by ? (flaggers.get(flagged_by) ?? null) : null,
      locked: !!locked_until && new Date(locked_until) > new Date(),
      latest_avg: avg(mine[0]),
      previous_avg: avg(mine[1]),
      latest_month: mine[0]?.month ?? null,
      reviewed_this_month: mine.some((r) => r.month === thisMonth),
      review_count: mine.length,
    };
  });
}

export async function loadEmployee(id: string) {
  const [employee] = await loadEmployees({ id });
  return employee ?? null;
}

export function readEmployeeInput(body: Record<string, unknown>) {
  const input: EmployeeInput = {
    name: str(body.name).trim().replace(/\s+/g, " "),
    username: str(body.username).trim().toLowerCase(),
    email: str(body.email).trim().toLowerCase(),
    department: str(body.department).trim().replace(/\s+/g, " "),
    role: str(body.role) === "manager" ? "manager" : "employee",
  };
  const problems = employeeProblems(input);
  const first = Object.values(problems)[0];
  return { input, problem: first ? fail(first, 400) : null };
}

// unique violations come back as 23505 - tell the manager which field clashed
export function conflictMessage(error: { code?: string; message?: string; details?: string }) {
  if (error.code !== "23505") return null;
  const text = `${error.message} ${error.details ?? ""}`;
  if (text.includes("email")) return fail("Someone already uses that email.", 409);
  return fail("That username is taken. Try another one.", 409);
}

const WORDS = [
  "Frost", "Harbor", "Cedar", "Glacier", "Maple", "River", "Summit", "Willow", "Coral", "Falcon",
  "Meadow", "Polar", "Amber", "Breeze", "Canyon", "Delta", "Ember", "Harvest", "Lagoon", "Orbit",
];

// easy to read out over the phone, and always passes the password rule
export function tempPassword() {
  const pick = () => WORDS[randomInt(WORDS.length)];
  return `${pick()}-${pick()}-${randomInt(1000, 10000)}`;
}

type IdContext = { params: Promise<{ id: string }> };

// the start of every /api/employees/[id] route: manager only, valid id, person exists
export async function managerAndTarget(req: Request, ctx: IdContext) {
  const me = await requireUser(req, "manager");
  if (me instanceof Response) return me;
  const { id } = await ctx.params;
  if (!isUuid(id)) return fail("We couldn't find that person.", 404);
  const target = await loadEmployee(id);
  if (!target) return fail("We couldn't find that person.", 404);
  return { me, target };
}
