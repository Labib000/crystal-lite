import { requireUser } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { conflictMessage, loadEmployee, loadEmployees, readEmployeeInput, tempPassword } from "@/lib/server/employees";
import { json, readBody } from "@/lib/server/http";

export async function GET(req: Request) {
  const me = await requireUser(req, "manager");
  if (me instanceof Response) return me;

  const status = new URL(req.url).searchParams.get("status") === "archived" ? "archived" : "active";
  const employees = await loadEmployees({ status });

  // the department picker should offer every department, archived people included
  const { data, error } = await db().from("employees").select("department");
  if (error) throw error;
  const departments = [...new Set(data.map((d) => d.department))].sort();

  return json({ employees, departments });
}

export async function POST(req: Request) {
  const me = await requireUser(req, "manager");
  if (me instanceof Response) return me;

  const { input, problem } = readEmployeeInput(await readBody(req));
  if (problem) return problem;

  const password = tempPassword();
  const { data: id, error } = await db().rpc("create_employee", {
    p_name: input.name,
    p_department: input.department,
    p_username: input.username,
    p_email: input.email,
    p_role: input.role,
    p_password: password,
  });
  if (error) {
    const conflict = conflictMessage(error);
    if (conflict) return conflict;
    throw error;
  }

  return json({ employee: await loadEmployee(id), temp_password: password }, 201);
}
