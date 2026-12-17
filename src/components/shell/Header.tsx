"use client";

import { faAnglesLeft, faAnglesRight, faBars, faCalendar } from "@fortawesome/free-solid-svg-icons";
import { Icon } from "@/components/ui/Icon";
import type { NavGroup, NavLink } from "./nav";
import { UserMenu } from "./UserMenu";

type Props = {
  active: { link: NavLink; group: NavGroup | null } | null;
  rail: boolean;
  onOpenMenu: () => void;
  onToggleRail: () => void;
};

const iconButton =
  "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-gray-500 transition hover:bg-gray-100 hover:text-navy";

export function Header({ active, rail, onOpenMenu, onToggleRail }: Props) {
  const month = new Date().toLocaleDateString("en-IN", { month: "long", year: "numeric" });

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-2 border-b border-gray-200/80 bg-white/85 px-3 backdrop-blur-md sm:gap-3 sm:px-6">
      <button type="button" onClick={onOpenMenu} aria-label="Open menu" className={`${iconButton} lg:hidden`}>
        <Icon icon={faBars} className="text-lg" />
      </button>
      <button
        type="button"
        onClick={onToggleRail}
        aria-label={rail ? "Expand sidebar" : "Collapse sidebar"}
        title={rail ? "Expand sidebar" : "Collapse sidebar"}
        className={`${iconButton} hidden lg:flex`}
      >
        <Icon icon={rail ? faAnglesRight : faAnglesLeft} />
      </button>

      <div className="min-w-0 flex-1">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 truncate text-xs text-gray-500">
          <span>{active?.group?.label ?? "Home"}</span>
          {active?.group && (
            <>
              <span className="text-gray-300">/</span>
              <span className="truncate">{active.link.label}</span>
            </>
          )}
        </nav>
        <p className="truncate text-[15px] font-semibold text-gray-900 sm:text-base">
          {active?.link.label ?? "Crystal People"}
        </p>
      </div>

      <span className="hidden items-center gap-2 rounded-full bg-gray-100 px-3 py-1.5 text-xs font-medium text-gray-600 md:inline-flex">
        <Icon icon={faCalendar} className="text-navy-light" />
        {month}
      </span>

      <UserMenu />
    </header>
  );
}
