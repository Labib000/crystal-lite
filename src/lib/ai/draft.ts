import type { GoalStatus } from "@/lib/goals";

// what the review page gets back from "Draft with AI"
export type DraftResult = {
  draft_comment: string;
  warnings: string[];
  goal_checks: { goal_id: string; status: GoalStatus; evidence: string }[];
  suggested_goals: { text: string; measure: string }[];
};
