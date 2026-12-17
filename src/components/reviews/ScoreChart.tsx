"use client";

import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { DIMENSIONS, monthLabel, type Review } from "@/lib/reviews";

const COLOURS = { output_quality: "#1e4d8c", attendance: "#0ea5e9", teamwork: "#10b981" } as const;

function useReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function ScoreChart({ reviews, height = 240 }: { reviews: Review[]; height?: number }) {
  const still = useReducedMotion();
  // oldest on the left
  const data = [...reviews]
    .sort((a, b) => a.month.localeCompare(b.month))
    .map((r) => ({ month: monthLabel(r.month, "short"), output_quality: r.output_quality, attendance: r.attendance, teamwork: r.teamwork }));

  return (
    <div style={{ height }} className="w-full" role="img" aria-label="Scores over time">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -24 }}>
          <CartesianGrid stroke="#eef0f4" vertical={false} />
          <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#6b7280" }} tickLine={false} axisLine={{ stroke: "#e5e7eb" }} interval="preserveStartEnd" />
          <YAxis domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} tick={{ fontSize: 11, fill: "#6b7280" }} tickLine={false} axisLine={false} />
          <Tooltip
            contentStyle={{ borderRadius: 10, border: "1px solid #e5e7eb", boxShadow: "0 8px 24px rgb(0 0 0 / 0.08)", fontSize: 12 }}
            labelStyle={{ fontWeight: 600, color: "#111827" }}
          />
          <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, paddingTop: 4 }} />
          {DIMENSIONS.map((d) => (
            <Line
              key={d.key}
              type="monotone"
              dataKey={d.key}
              name={d.label}
              stroke={COLOURS[d.key]}
              strokeWidth={2.5}
              dot={{ r: 3, strokeWidth: 0, fill: COLOURS[d.key] }}
              activeDot={{ r: 5 }}
              isAnimationActive={!still}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
