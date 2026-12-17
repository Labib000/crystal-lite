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
