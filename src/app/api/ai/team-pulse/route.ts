import { requireUser } from "@/lib/server/auth";
import { aiFailure, generateJson, isObj, LONG_TIMEOUT_MS, list, text } from "@/lib/server/ai";
import { db } from "@/lib/server/db";
import { json } from "@/lib/server/http";
import { SUGGESTABLE_FLAGS, type PulsePerson, type PulseResult } from "@/lib/ai/pulse";
import type { OverviewGoal, OverviewPerson } from "@/lib/overview";
import { pulseFacts, type PulseReview } from "@/lib/pulse";
import { currentMonth } from "@/lib/reviews";
import type { FlagType } from "@/lib/team";

const callout = {
  type: "object",
  properties: {
    person_key: { type: "string" },
    reason: { type: "string", description: "One short sentence." },
    evidence: { type: "array", maxItems: 3, items: { type: "string" }, description: "Short facts with numbers, from the data." },
  },
  required: ["person_key", "reason", "evidence"],
};

const SCHEMA = {
  type: "object",
  properties: {
    headline: { type: "string" },
    at_risk: { type: "array", maxItems: 5, items: callout },
    rising: { type: "array", maxItems: 5, items: callout },
    department_notes: { type: "array", maxItems: 4, items: { type: "string" } },
    suggested_flags: {
      type: "array",
      maxItems: 5,
      items: {
        type: "object",
        properties: { person_key: { type: "string" }, flag_type: { type: "string", enum: SUGGESTABLE_FLAGS }, note: { type: "string" } },
        required: ["person_key", "flag_type", "note"],
      },
    },
  },
  required: ["headline", "at_risk", "rising", "department_notes", "suggested_flags"],
};

const INSTRUCTIONS = `Read the team facts in DATA and give the manager a short pulse check. Refer to people only by their "key" in person_key fields; you may use first names in text.
- rule_based_signals were worked out by code from the same facts. Start from them: everyone in needs_a_look belongs in at_risk and everyone in improving belongs in rising, unless their facts clearly say otherwise. Add others only if the facts support it.
- headline: one sentence on the most important thing about the team right now, with one number. Name the biggest concern or win, not just the average.
- at_risk: most serious first, up to 5. reason is one plain sentence on what is going wrong.
- rising: up to 5. Nobody can be in both lists.
- evidence: 1-3 short facts with numbers taken from DATA, e.g. "Attendance 2 in November", "Missed last 2 goals".
- department_notes: 1-4 short notes comparing departments or naming a pattern inside one.
- suggested_flags: needs_attention for a person in at_risk with a real, recent problem; top_performer for someone with an average of 4.5 or more in their last 2 reviews; probation only for a serious problem lasting 3+ months. Never suggest the flag a person already has (current_flag). Keep each note under 25 words.
Do not mention anyone not in DATA. If people haven't been reviewed this month, their latest review is still their current picture.`;

export async function GET(req: Request) {
  const me = await requireUser(req, "manager");
  if (me instanceof Response) return me;

  const [people, reviews, goals] = await Promise.all([
    db().from("employees").select("id, name, department, flag_type").eq("status", "active").eq("role", "employee").returns<OverviewPerson[]>(),
    db().from("reviews").select("employee_id, month, output_quality, attendance, teamwork, comment").returns<PulseReview[]>(),
    db().from("goals").select("id, employee_id, text, measure, status, target_month").returns<OverviewGoal[]>(),
  ]);
  for (const r of [people, reviews, goals]) if (r.error) throw r.error;

  const { input, keys, reviewedPeople } = pulseFacts(people.data!, reviews.data!, goals.data!, currentMonth());
  const who = (v: unknown): PulsePerson | undefined => {
    const ref = keys.get(text(v, 10));
    return ref && { id: ref.id, name: ref.name, department: ref.department, flag_type: ref.flag_type };
  };

  try {
    const { data, cached, at, stale } = await generateJson<Omit<PulseResult, "people" | "generated_at" | "cached" | "stale">>({
      feature: "team-pulse",
      instructions: INSTRUCTIONS,
      input,
      schema: SCHEMA,
      force: new URL(req.url).searchParams.get("refresh") === "1",
      timeoutMs: LONG_TIMEOUT_MS,
      lastGood: "team",
      check: (v) => {
        if (!isObj(v)) throw new Error("not an object");
        const headline = text(v.headline, 300);
        if (!headline) throw new Error("no headline");
        const seen = new Set<string>();
        const callouts = (raw: unknown) =>
          list(raw)
            .filter(isObj)
            .map((c) => ({ person: who(c.person_key), reason: text(c.reason, 240), evidence: list(c.evidence).map((e) => text(e, 120)).filter(Boolean).slice(0, 3) }))
            .filter((c): c is { person: PulsePerson; reason: string; evidence: string[] } => {
              // unknown people and repeats are dropped; at risk is read first, so it wins
              if (!c.person || !c.reason || seen.has(c.person.id)) return false;
              seen.add(c.person.id);
              return true;
            })
            .slice(0, 5);
        const at_risk = callouts(v.at_risk);
        const rising = callouts(v.rising);
        // the rules already found people worth a look, so empty lists mean Gemini cut a corner
        const signals = input.rule_based_signals;
        if ((signals.needs_a_look.length && !at_risk.length) || (signals.improving.length && !rising.length)) throw new Error("lazy reply: empty lists");
        const flagged = new Set<string>();
        const suggested_flags = list(v.suggested_flags)
          .filter(isObj)
          .map((s) => ({ person: who(s.person_key), flag_type: s.flag_type as FlagType, note: text(s.note, 280) }))
          .filter((s): s is { person: PulsePerson; flag_type: FlagType; note: string } => {
            if (!s.person || !SUGGESTABLE_FLAGS.includes(s.flag_type) || s.person.flag_type === s.flag_type || flagged.has(s.person.id)) return false;
            flagged.add(s.person.id);
            return true;
          })
          .slice(0, 5);
        return {
          headline,
          at_risk,
          rising,
          department_notes: list(v.department_notes).map((n) => text(n, 240)).filter(Boolean).slice(0, 4),
          suggested_flags,
        };
      },
    });
    // a fallback answer can be days old: drop anyone who's left and use today's flags
    const today = new Map([...keys.values()].map((k) => [k.id, k]));
    const current = <X extends { person: PulsePerson }>(list: X[]) =>
      list.filter((x) => today.has(x.person.id)).map((x) => ({ ...x, person: { ...x.person, flag_type: today.get(x.person.id)!.flag_type } }));
    return json({
      ...data,
      at_risk: current(data.at_risk),
      rising: current(data.rising),
      suggested_flags: current(data.suggested_flags).filter((s) => s.person.flag_type !== s.flag_type),
      people: reviewedPeople,
      generated_at: at,
      cached,
      stale: !!stale,
    } satisfies PulseResult);
  } catch (err) {
    return aiFailure(err);
  }
}
