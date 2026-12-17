import "server-only";
import { db } from "./db";
import type { Goal } from "@/lib/goals";

export async function employeeGoals(employeeId: string): Promise<Goal[]> {
  const { data, error } = await db()
    .from("goals")
    .select("id, text, measure, status, target_month, set_in_review_id, created_at")
    .eq("employee_id", employeeId)
    .order("target_month", { ascending: false })
    .order("created_at", { ascending: true })
    .returns<Goal[]>();
  if (error) throw error;
  return data;
}

export type TeamGoal = Goal & { employee_id: string; name: string; department: string; employee_status: "active" | "archived" };

// every goal with who it belongs to, for the manager's goals page
export async function allGoals(): Promise<TeamGoal[]> {
  const [{ data: goals, error }, { data: people, error: peopleError }] = await Promise.all([
    db()
      .from("goals")
      .select("id, employee_id, text, measure, status, target_month, set_in_review_id, created_at")
      .order("target_month", { ascending: false })
      .returns<(Goal & { employee_id: string })[]>(),
    db().from("employees").select("id, name, department, status"),
  ]);
  if (error) throw error;
  if (peopleError) throw peopleError;
  const byId = new Map(people.map((p) => [p.id, p]));
  return goals
    .map((g) => {
      const who = byId.get(g.employee_id);
      return who ? { ...g, name: who.name, department: who.department, employee_status: who.status } : null;
    })
    .filter((g): g is TeamGoal => !!g)
    .sort((a, b) => b.target_month.localeCompare(a.target_month) || a.name.localeCompare(b.name));
}
