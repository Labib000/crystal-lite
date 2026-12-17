"use client";

import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { axisTick, ChartFrame, gridStroke, tooltipProps, useReducedMotion } from "@/components/charts/kit";
import type { Overview } from "@/lib/overview";
import { DIMENSIONS } from "@/lib/reviews";

type Row = Overview["departments"][number];

// one hue: it's one measure (latest average) compared across departments
const BAR = "#257de0";

function DeptTooltip({ active, payload }: { active?: boolean; payload?: { payload: Row }[] }) {
  const row = payload?.[0]?.payload;
  if (!active || !row) return null;
  return (
    <div style={tooltipProps.contentStyle} className="bg-white px-3 py-2">
      <p className="font-semibold text-gray-900">{row.department}</p>
      <p className="mb-1 text-gray-500">
        {row.people} {row.people === 1 ? "person" : "people"} · average {row.average.toFixed(1)}
      </p>
      {DIMENSIONS.map((d) => (
        <p key={d.key} className="flex justify-between gap-6 text-gray-700">
          <span>{d.label}</span>
          <span className="font-medium tabular-nums">{row[d.key].toFixed(1)}</span>
        </p>
      ))}
    </div>
  );
}

export function DepartmentChart({ departments, height = 240 }: { departments: Row[]; height?: number }) {
  const still = useReducedMotion();
  return (
    <ChartFrame
      label="Latest average by department"
      height={height}
      table={{
        columns: ["Department", "People", "Average", ...DIMENSIONS.map((d) => d.short)],
        rows: departments.map((d) => [d.department, d.people, d.average.toFixed(1), ...DIMENSIONS.map((x) => d[x.key].toFixed(1))]),
      }}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={departments} layout="vertical" margin={{ top: 4, right: 36, bottom: 0, left: 8 }} barCategoryGap={8}>
          <CartesianGrid stroke={gridStroke} horizontal={false} />
          <XAxis type="number" domain={[0, 5]} ticks={[0, 1, 2, 3, 4, 5]} tick={axisTick} tickLine={false} axisLine={false} />
          <YAxis type="category" dataKey="department" width={80} tick={{ ...axisTick, fill: "#374151" }} tickLine={false} axisLine={false} />
          <Tooltip content={<DeptTooltip />} cursor={{ fill: "#f3f4f6" }} />
          <Bar dataKey="average" fill={BAR} radius={[0, 4, 4, 0]} maxBarSize={22} isAnimationActive={!still}>
            <LabelList dataKey="average" position="right" formatter={(v: unknown) => Number(v).toFixed(1)} style={{ fontSize: 12, fill: "#374151", fontWeight: 600 }} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}
