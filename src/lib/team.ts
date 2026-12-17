import type { Role } from "./types";

export const FLAG_TYPES = ["needs_attention", "top_performer", "probation", "new_joiner"] as const;
export type FlagType = (typeof FLAG_TYPES)[number];

export type Employee = {
  id: string;
  name: string;
  username: string;
  email: string | null;
  role: Role;
  department: string;
  status: "active" | "archived";
  archived_at: string | null;
  flag_type: FlagType | null;
  flag_note: string | null;
  flagged_at: string | null;
  flagged_by_name: string | null;
  locked: boolean;
  must_change_password: boolean;
  password_changed_at: string | null;
  created_at: string;
  latest_avg: number | null;
  previous_avg: number | null;
  latest_month: string | null;
  reviewed_this_month: boolean;
  review_count: number;
};

export type EmployeeInput = {
  name: string;
  username: string;
  email: string;
  department: string;
  role: Role;
};

export const NOTE_MAX = 280;

export function isFlagType(value: unknown): value is FlagType {
  return typeof value === "string" && (FLAG_TYPES as readonly string[]).includes(value);
}

// same checks on both sides so the form can say what's wrong before submitting
export function employeeProblems(input: EmployeeInput) {
  const problems: Partial<Record<keyof EmployeeInput, string>> = {};
  const name = input.name.trim();
  if (name.length < 2 || name.length > 80) problems.name = "Enter their full name (2-80 characters).";
  if (!/^[a-z0-9._-]{3,30}$/.test(input.username.trim().toLowerCase()))
    problems.username = "3-30 characters: lowercase letters, numbers, dots, dashes or underscores.";
  const email = input.email.trim();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) problems.email = "That email doesn't look right.";
  const dept = input.department.trim();
  if (dept.length < 2 || dept.length > 40) problems.department = "Pick or add a department.";
  if (input.role !== "manager" && input.role !== "employee") problems.role = "Pick a role.";
  return problems;
}

export function trend(e: Pick<Employee, "latest_avg" | "previous_avg">): "up" | "down" | "flat" | null {
  if (e.latest_avg == null || e.previous_avg == null) return null;
  const diff = e.latest_avg - e.previous_avg;
  if (diff >= 0.3) return "up";
  if (diff <= -0.3) return "down";
  return "flat";
}

export { currentMonth } from "./reviews";
