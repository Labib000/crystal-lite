"use client";

import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AREA_COLOURS, axisTick, ChartFrame, gridStroke, legendText, tooltipProps, useReducedMotion } from "@/components/charts/kit";
import { DIMENSIONS, monthLabel, type Scores } from "@/lib/reviews";

// zoom lets the team chart start just below its lowest value; single people keep the full 1-5 scale
export function ScoreChart({
  reviews,
  height = 240,
  label = "Scores over time",
  zoom = false,
}: {
  reviews: (Scores & { month: string })[];
  height?: number;
  label?: string;
  zoom?: boolean;
}) {
  const still = useReducedMotion();
  // oldest on the left
  const data = [...reviews]
    .sort((a, b) => a.month.localeCompare(b.month))
    .map((r) => ({ month: monthLabel(r.month, "short"), output_quality: r.output_quality, attendance: r.attendance, teamwork: r.teamwork }));

  const lowest = Math.min(...data.flatMap((r) => DIMENSIONS.map((d) => r[d.key])));
  const floor = zoom ? Math.max(1, Math.floor(lowest * 2) / 2 - 0.5) : 1;
  const ticks = [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5].filter((t) => t >= floor && (zoom || Number.isInteger(t)));

  return (
    <ChartFrame
      label={label}
      height={height}
      table={{ columns: ["Month", ...DIMENSIONS.map((d) => d.label)], rows: [...data].reverse().map((r) => [r.month, ...DIMENSIONS.map((d) => (zoom ? r[d.key].toFixed(1) : r[d.key]))]) }}
    >
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -24 }}>
          <CartesianGrid stroke={gridStroke} vertical={false} />
          <XAxis dataKey="month" tick={axisTick} tickLine={false} axisLine={{ stroke: "#e5e7eb" }} interval="preserveStartEnd" />
          <YAxis domain={[floor, 5]} ticks={ticks} allowDecimals tick={axisTick} tickLine={false} axisLine={false} />
          <Tooltip {...tooltipProps} cursor={{ stroke: "#d1d5db" }} />
          <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, paddingTop: 4 }} formatter={legendText} />
          {DIMENSIONS.map((d) => (
            <Line
              key={d.key}
              type="linear"
              dataKey={d.key}
              name={d.label}
              stroke={AREA_COLOURS[d.key]}
              strokeWidth={2}
              dot={{ r: 4, strokeWidth: 2, stroke: "#fff", fill: AREA_COLOURS[d.key] }}
              activeDot={{ r: 6, strokeWidth: 2, stroke: "#fff" }}
              isAnimationActive={!still}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}
