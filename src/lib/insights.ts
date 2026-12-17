import type { Goal } from "./goals";
import { average, DIMENSIONS, type Dimension, type Scores } from "./reviews";

// plain rules over the review history. The AI work later builds on top of these.

type Change = { now: number; change: number | null };
// anything with a month and the three scores - a full review works too
export type Scored = Scores & { month: string };

const round = (n: number) => Math.round(n * 10) / 10;
const newestFirst = (reviews: Scored[]) => [...reviews].sort((a, b) => b.month.localeCompare(a.month));

export function latestChange(reviews: Scored[]) {
  const [latest, previous] = newestFirst(reviews);
  if (!latest) return null;
  const diff = (a: number, b?: number) => (b === undefined ? null : round(a - b));
  const dims = Object.fromEntries(
    DIMENSIONS.map((d) => [d.key, { now: latest[d.key], change: diff(latest[d.key], previous?.[d.key]) }]),
  ) as Record<Dimension, Change>;
  return {
    month: latest.month,
    average: { now: average(latest), change: previous ? round(average(latest) - average(previous)) : null },
    ...dims,
  };
}

function recentAverages(reviews: Scored[], take = 3) {
  const recent = newestFirst(reviews).slice(0, take);
  return DIMENSIONS.map((d) => ({ ...d, value: round(recent.reduce((s, r) => s + r[d.key], 0) / recent.length) }));
}

export function strongest(reviews: Scored[]) {
  if (!reviews.length) return null;
  return [...recentAverages(reviews)].sort((a, b) => b.value - a.value)[0];
}

export function toWatch(reviews: Scored[]) {
  if (!reviews.length) return null;
  return [...recentAverages(reviews)].sort((a, b) => a.value - b.value)[0];
}

// how many months in a row a score has gone the same way, counting back from the latest
export function streaks(reviews: Scored[]) {
  const list = newestFirst(reviews);
  return DIMENSIONS.map((d) => {
    let up = 0;
    let down = 0;
    for (let i = 0; i < list.length - 1; i++) {
      const step = list[i][d.key] - list[i + 1][d.key];
      if (step > 0 && down === 0) up++;
      else if (step < 0 && up === 0) down++;
      else break;
    }
    return { ...d, up, down };
  });
}

const lower = (label: string) => label.charAt(0).toLowerCase() + label.slice(1);

export function growthSummary(reviews: Scored[], goals: Goal[] = []): string[] {
  if (!reviews.length) return [];
  if (reviews.length === 1) {
    const best = strongest(reviews)!;
    return [`One review so far. ${best.label} is where you started strongest.`, "Trends show up after a couple of months."];
  }

  const lines: string[] = [];
  const list = newestFirst(reviews);
  const moves = streaks(reviews);

  const falling = moves.filter((m) => m.down >= 2).sort((a, b) => b.down - a.down)[0];
  const rising = moves.filter((m) => m.up >= 2).sort((a, b) => b.up - a.up)[0];
  if (rising) lines.push(`${rising.label} has gone up ${rising.up} months in a row. Keep doing what you're doing.`);
  if (falling) lines.push(`${falling.label} has slipped ${falling.down} months in a row, so it's the one to focus on.`);

  const steady = DIMENSIONS.find((d) => list.every((r) => r[d.key] >= 4) && d.key !== rising?.key);
  if (steady) lines.push(`${steady.label} has been 4 or higher in every review.`);

  const watch = toWatch(reviews)!;
  const best = strongest(reviews)!;
  if (!falling && watch.value < 3.5 && watch.key !== best.key) {
    lines.push(`${watch.label} is your lowest area lately (${watch.value.toFixed(1)} on average), so it's the one to work on.`);
  }
  if (!steady && !rising && best.value >= 3.5) {
    lines.push(`Your strongest area lately is ${lower(best.label)} (${best.value.toFixed(1)} on average).`);
  }

  const change = latestChange(reviews)!;
  if (lines.length < 2 && change.average.change !== null) {
    const c = change.average.change;
    lines.push(
      c > 0
        ? `Your average went up ${c.toFixed(1)} since the month before.`
        : c < 0
          ? `Your average dipped ${Math.abs(c).toFixed(1)} since the month before.`
          : "Your average held steady since the month before.",
    );
  }

  const closed = goals.filter((g) => g.status !== "open").slice(0, 3);
  if (closed.length === 1) {
    const [g] = closed;
    lines.push(
      g.status === "met"
        ? `You met your last goal: "${g.text}".`
        : `Your last goal, "${g.text}", was ${g.status === "partly" ? "partly met" : "missed"}.`,
    );
  } else if (closed.length) {
    const met = closed.filter((g) => g.status === "met").length;
    lines.push(
      met === 0
        ? `None of your last ${closed.length} goals were fully met yet. This month's goal is a fresh start.`
        : `You met ${met} of your last ${closed.length} goals.`,
    );
  }

  if (reviews.length === 2) lines.push("Only two reviews so far, so these trends are early.");
  return lines.slice(0, 4);
}
