export const DIMENSIONS = [
  { key: "output_quality", label: "Output quality", short: "Q" },
  { key: "attendance", label: "Attendance", short: "A" },
  { key: "teamwork", label: "Teamwork", short: "T" },
] as const;

export type Dimension = (typeof DIMENSIONS)[number]["key"];
export type Scores = Record<Dimension, number>;

export const SCORE_LABELS = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];

export const COMMENT_MIN = 10;
export const COMMENT_MAX = 2000;
export const MONTHS_BACK = 11; // this month + the 11 before it

export type Review = Scores & {
  id: string;
  employee_id: string;
  month: string;
  comment: string;
  manager_name: string | null;
  created_at: string;
  updated_at: string;
};

export type ReviewInput = Scores & { employee_id: string; month: string; comment: string };

// a review plus who it's about, for lists that span people
export type ReviewRow = Review & { employee_name: string; department: string; employee_status: "active" | "archived" };

export type MonthEntry = {
  employee: { id: string; name: string; username: string; department: string };
  review: Review | null;
};

// The team is in India, so "this month" follows IST on the server and in the browser alike.
export function currentMonth(now = new Date()) {
  const ym = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit" }).format(now);
  return `${ym.slice(0, 7)}-01`;
}

export function shiftMonth(month: string, by: number) {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + by, 1));
  return d.toISOString().slice(0, 10);
}

export function reviewableMonths(now = new Date()) {
  const first = currentMonth(now);
  return Array.from({ length: MONTHS_BACK + 1 }, (_, i) => shiftMonth(first, -i));
}

export function isReviewableMonth(month: string, now = new Date()) {
  return /^\d{4}-\d{2}-01$/.test(month) && reviewableMonths(now).includes(month);
}

export function monthLabel(month: string, style: "long" | "short" = "long") {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-IN", {
    month: style,
    year: "numeric",
    timeZone: "UTC",
  });
}

export function average(s: Scores) {
  return Math.round(((s.output_quality + s.attendance + s.teamwork) / 3) * 10) / 10;
}

export function reviewProblems(input: Partial<Scores> & { comment: string }) {
  const problems: Partial<Record<Dimension | "comment", string>> = {};
  for (const d of DIMENSIONS) {
    const v = input[d.key];
    if (!Number.isInteger(v) || (v as number) < 1 || (v as number) > 5) problems[d.key] = `Pick a score for ${d.label.toLowerCase()}.`;
  }
  const comment = input.comment.trim();
  if (comment.length < COMMENT_MIN) problems.comment = `Write at least ${COMMENT_MIN} characters of feedback.`;
  else if (comment.length > COMMENT_MAX) problems.comment = `Keep it under ${COMMENT_MAX} characters.`;
  return problems;
}
