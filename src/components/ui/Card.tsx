import type { ReactNode } from "react";
import { faArrowDown, faArrowUp, faMinus } from "@fortawesome/free-solid-svg-icons";
import { Icon } from "./Icon";

export function Change({ value, className = "" }: { value: number | null; className?: string }) {
  if (value === null) return null;
  const up = value > 0;
  const flat = value === 0;
  return (
    <span
      className={`inline-flex items-center gap-1 text-xs font-medium ${flat ? "text-gray-400" : up ? "text-green-600" : "text-red-600"} ${className}`}
      title="Change since the month before"
    >
      <Icon icon={flat ? faMinus : up ? faArrowUp : faArrowDown} className="text-[10px]" />
      {flat ? "same" : `${up ? "+" : "−"}${Math.abs(value) % 1 ? Math.abs(value).toFixed(1) : Math.abs(value)}`}
      <span className="sr-only">since the month before</span>
    </span>
  );
}

export function Card({ title, icon, action, children, className = "" }: { title: string; icon?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`min-w-0 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-200 sm:p-6 ${className}`}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-gray-900">
          {icon}
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}
