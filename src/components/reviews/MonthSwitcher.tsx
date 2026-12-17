"use client";

import { faChevronLeft, faChevronRight } from "@fortawesome/free-solid-svg-icons";
import { Dropdown } from "@/components/ui/Dropdown";
import { Icon } from "@/components/ui/Icon";
import { monthLabel, reviewableMonths, shiftMonth } from "@/lib/reviews";

export function MonthSwitcher({ month, onChange }: { month: string; onChange: (m: string) => void }) {
  const months = reviewableMonths();
  const newest = months[0];
  const oldest = months[months.length - 1];
  const button =
    "flex h-10 w-10 shrink-0 items-center justify-center text-gray-500 transition hover:bg-gray-50 hover:text-navy disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent";

  return (
    <div className="inline-flex w-full items-center rounded-lg bg-white shadow-sm ring-1 ring-gray-200 sm:w-auto">
      <button type="button" className={`${button} rounded-l-lg`} onClick={() => onChange(shiftMonth(month, -1))} disabled={month <= oldest} aria-label="Previous month">
        <Icon icon={faChevronLeft} className="text-xs" />
      </button>
      <Dropdown
        ariaLabel="Month"
        variant="bare"
        value={month}
        onChange={onChange}
        className="min-w-0 flex-1 border-x border-gray-200 sm:w-48 sm:flex-none"
        options={months.map((m) => ({ value: m, label: monthLabel(m), hint: m === newest ? "Now" : undefined }))}
      />
      <button type="button" className={`${button} rounded-r-lg`} onClick={() => onChange(shiftMonth(month, 1))} disabled={month >= newest} aria-label="Next month">
        <Icon icon={faChevronRight} className="text-xs" />
      </button>
    </div>
  );
}
