import { faCircle, faCircleCheck, faCircleHalfStroke, faCircleXmark } from "@fortawesome/free-solid-svg-icons";
import type { badgeTones } from "@/components/ui/Badge";

export type GoalStatus = "open" | "met" | "partly" | "missed";

export type Goal = {
  id: string;
  text: string;
  measure: string | null;
  status: GoalStatus;
  target_month: string;
  set_in_review_id: string | null;
  created_at: string;
};

export const GOAL_META: Record<GoalStatus, { label: string; icon: typeof faCircle; tone: keyof typeof badgeTones }> = {
  met: { label: "Met", icon: faCircleCheck, tone: "green" },
  partly: { label: "Partly", icon: faCircleHalfStroke, tone: "amber" },
  missed: { label: "Missed", icon: faCircleXmark, tone: "red" },
  open: { label: "In progress", icon: faCircle, tone: "blue" },
};
