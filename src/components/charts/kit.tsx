"use client";

import { useState, type ReactNode } from "react";
import { faChartLine, faTable } from "@fortawesome/free-solid-svg-icons";
import { Icon } from "@/components/ui/Icon";
import type { Dimension } from "@/lib/reviews";

// one colour per area everywhere. Checked for colour-blind separation on white;
// orange and aqua are a bit light, so every chart also offers a table view
export const AREA_COLOURS: Record<Dimension, string> = { output_quality: "#257de0", attendance: "#f47230", teamwork: "#00b894" };

export const axisTick = { fontSize: 11, fill: "#6b7280" };
export const gridStroke = "#eef0f4";
export const tooltipProps = {
  contentStyle: { borderRadius: 10, border: "1px solid #e5e7eb", boxShadow: "0 8px 24px rgb(0 0 0 / 0.08)", fontSize: 12 },
  labelStyle: { fontWeight: 600, color: "#111827" },
  itemStyle: { color: "#374151", padding: "1px 0" },
};
// legend words stay grey; the dot next to them carries the colour
export const legendText = (value: string) => <span style={{ color: "#4b5563" }}>{value}</span>;

export function useReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

type Table = { columns: string[]; rows: (string | number)[][] };

// the chart, plus a switch to see the same numbers as a table
export function ChartFrame({ label, height, table, children }: { label: string; height: number; table: Table; children: ReactNode }) {
  const [asTable, setAsTable] = useState(false);
  return (
    <div>
      {asTable ? (
        <div className="scroll-thin overflow-auto rounded-lg ring-1 ring-gray-100" style={{ maxHeight: height }}>
          <table className="w-full text-left text-sm">
            <caption className="sr-only">{label}</caption>
            <thead className="sticky top-0 bg-gray-50 text-xs text-gray-500">
              <tr>
                {table.columns.map((c, i) => (
                  <th key={c} scope="col" className={`px-3 py-2 font-medium ${i ? "text-right" : ""}`}>
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {table.rows.map((row) => (
                <tr key={String(row[0])}>
                  {row.map((cell, i) => (
                    <td key={i} className={`px-3 py-2 ${i ? "text-right text-gray-900 tabular-nums" : "text-gray-600"}`}>
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div style={{ height }} className="w-full" role="img" aria-label={label}>
          {children}
        </div>
      )}
      <div className="mt-2 flex justify-end">
        <button
          type="button"
          onClick={() => setAsTable((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-gray-500 transition hover:bg-gray-50 hover:text-navy"
        >
          <Icon icon={asTable ? faChartLine : faTable} className="text-[10px]" />
          {asTable ? "View as chart" : "View as table"}
        </button>
      </div>
    </div>
  );
}
