"use client";

import Link from "next/link";
import { faChevronDown } from "@fortawesome/free-solid-svg-icons";
import { Icon } from "@/components/ui/Icon";
import type { NavGroup as Group, NavLink } from "./nav";
import { NavDot, useNavDot } from "./NavDots";

const rowBase =
  "group/row relative flex h-11 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors duration-200";

export function RailTooltip({ label, show }: { label: string; show: boolean }) {
  if (!show) return null;
  return (
    <span className="pointer-events-none absolute top-1/2 left-full z-50 ml-3 -translate-y-1/2 translate-x-1 rounded-md bg-gray-900 px-2.5 py-1.5 text-xs font-medium whitespace-nowrap text-white opacity-0 shadow-lg transition duration-150 group-hover/row:translate-x-0 group-hover/row:opacity-100 group-focus-visible/row:opacity-100">
      {label}
    </span>
  );
}

function ActiveBar({ show }: { show: boolean }) {
  return (
    <span
      className={`absolute top-2 bottom-2 left-0 w-[3px] rounded-full bg-sky-400 transition-all duration-300 ${
        show ? "scale-y-100 opacity-100" : "scale-y-0 opacity-0"
      }`}
    />
  );
}

export function NavSingle({
  link,
  active,
  rail,
  onNavigate,
}: {
  link: NavLink;
  active: boolean;
  rail: boolean;
  onNavigate: () => void;
}) {
  const dot = useNavDot(link.href);
  return (
    <Link
      href={link.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={`${rowBase} ${rail ? "justify-center px-0" : ""} ${
        active ? "bg-white/10 text-white" : "text-white/70 hover:bg-white/5 hover:text-white"
      }`}
    >
      <ActiveBar show={active} />
      <Icon icon={link.icon} className="shrink-0 text-[15px]" />
      <span className={rail ? "sr-only" : "truncate"}>
        {link.label}
        {dot && <span className="sr-only"> (new)</span>}
      </span>
      {dot && <NavDot rail={rail} />}
      <RailTooltip label={link.label} show={rail} />
    </Link>
  );
}

type Props = {
  group: Group;
  open: boolean;
  rail: boolean;
  activeHref: string | null;
  onToggle: () => void;
  onNavigate: () => void;
};

export function NavGroup({ group, open, rail, activeHref, onToggle, onNavigate }: Props) {
  const containsActive = group.items.some((item) => item.href === activeHref);
  const panelId = `nav-${group.id}`;
  const expanded = open && !rail;

  return (
    <div>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        aria-controls={panelId}
        className={`${rowBase} ${rail ? "justify-center px-0" : ""} ${
          containsActive ? "text-white" : "text-white/70 hover:bg-white/5 hover:text-white"
        } ${rail && containsActive ? "bg-white/10" : ""}`}
      >
        <ActiveBar show={rail && containsActive} />
        <Icon icon={group.icon} className="shrink-0 text-[15px]" />
        {!rail && (
          <>
            <span className="flex-1 truncate text-left">{group.label}</span>
            <Icon
              icon={faChevronDown}
              className={`text-[11px] text-white/50 transition-transform duration-300 motion-reduce:transition-none ${
                expanded ? "rotate-180" : ""
              }`}
            />
          </>
        )}
        {rail && <span className="sr-only">{group.label}</span>}
        <RailTooltip label={group.label} show={rail} />
      </button>

      <div
        id={panelId}
        inert={!expanded}
        className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none ${
          expanded ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        }`}
      >
        <div className="overflow-hidden">
          <ul className="mt-1 mb-2 ml-[1.4rem] space-y-0.5 border-l border-white/10 pl-3">
            {group.items.map((item, i) => {
              const active = item.href === activeHref;
              return (
                <li
                  key={item.href}
                  className={`transition duration-300 motion-reduce:transition-none ${
                    expanded ? "translate-x-0 opacity-100" : "-translate-x-1 opacity-0"
                  }`}
                  style={{ transitionDelay: expanded ? `${60 + i * 40}ms` : "0ms" }}
                >
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={`relative flex h-10 items-center gap-3 rounded-md px-3 text-sm transition-colors duration-200 ${
                      active
                        ? "bg-white/10 font-medium text-white"
                        : "text-white/60 hover:bg-white/5 hover:text-white"
                    }`}
                  >
                    <span
                      className={`absolute top-2 bottom-2 -left-[13px] w-[3px] rounded-full bg-sky-400 transition-all duration-300 ${
                        active ? "scale-y-100 opacity-100" : "scale-y-0 opacity-0"
                      }`}
                    />
                    <Icon icon={item.icon} className={`text-[13px] ${active ? "text-sky-300" : "text-white/40"}`} />
                    <span className="truncate">{item.label}</span>
                    <SubDot href={item.href} />
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </div>
  );
}

function SubDot({ href }: { href: string }) {
  return useNavDot(href) ? <NavDot /> : null;
}
