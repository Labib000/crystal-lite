// the employee's AI growth summary, as the /me page gets it
export type GrowthSummary = {
  trend_sentence: string;
  strengths: string[];
  focus_area: { area: string; why: string };
  actions: string[];
};
