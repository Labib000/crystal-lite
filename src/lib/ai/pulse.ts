import type { FlagType } from "@/lib/team";

export type PulsePerson = { id: string; name: string; department: string; flag_type: FlagType | null };
export type PulseResult = {
  headline: string;
  at_risk: { person: PulsePerson; reason: string; evidence: string[] }[];
  rising: { person: PulsePerson; reason: string; evidence: string[] }[];
  department_notes: string[];
  suggested_flags: { person: PulsePerson; flag_type: FlagType; note: string }[];
  people: number;
  generated_at: string;
  cached: boolean;
  // Gemini didn't answer, so this is the last good pulse
  stale: boolean;
};

export const SUGGESTABLE_FLAGS: FlagType[] = ["needs_attention", "top_performer", "probation"];
