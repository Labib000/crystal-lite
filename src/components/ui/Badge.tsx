import type { ReactNode } from "react";
import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import { Icon } from "./Icon";

export const badgeTones = {
  gray: "bg-gray-100 text-gray-700 ring-gray-200",
  navy: "bg-navy/5 text-navy-light ring-navy-light/15",
  amber: "bg-amber-50 text-amber-800 ring-amber-200",
  green: "bg-green-50 text-green-800 ring-green-200",
  red: "bg-red-50 text-red-700 ring-red-200",
  blue: "bg-sky-50 text-sky-800 ring-sky-200",
};

export function Badge({ tone = "gray", icon, children }: { tone?: keyof typeof badgeTones; icon?: IconDefinition; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset ${badgeTones[tone]}`}>
      {icon && <Icon icon={icon} className="text-[10px]" />}
      {children}
    </span>
  );
}
