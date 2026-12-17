"use client";

import Link from "next/link";
import { useState } from "react";
import { faRightFromBracket, faXmark } from "@fortawesome/free-solid-svg-icons";
import { Icon } from "@/components/ui/Icon";
import { Logo } from "@/components/Logo";
import { useSession } from "@/components/RequireRole";
import { homeFor } from "@/lib/session";
import { NavGroup, NavSingle, RailTooltip } from "./NavGroup";
import { findActive, type NavEntry } from "./nav";
import { initials } from "./initials";
import { useLogout } from "./useLogout";

type Props = {
  nav: NavEntry[];
  pathname: string;
  rail: boolean;
  mobileOpen: boolean;
  isDesktop: boolean;
  onClose: () => void;
  onExpandRail: () => void;
};

export function Sidebar({ nav, pathname, rail, mobileOpen, isDesktop, onClose, onExpandRail }: Props) {
  const { user } = useSession();
  const logOut = useLogout();

  const active = findActive(nav, pathname);
  const activeGroupId = active?.group?.id ?? null;

  // open the group for the current page, and follow it when the page changes
  const [openId, setOpenId] = useState<string | null>(activeGroupId);
  const [seenGroupId, setSeenGroupId] = useState(activeGroupId);
  if (activeGroupId !== seenGroupId) {
    setSeenGroupId(activeGroupId);
    if (activeGroupId) setOpenId(activeGroupId);
  }

  function toggle(id: string) {
    if (rail) {
      onExpandRail();
      setOpenId(id);
      return;
    }
    setOpenId((current) => (current === id ? null : id));
  }

  const hidden = !isDesktop && !mobileOpen;

  return (
    <>
      <div
        onClick={onClose}
        aria-hidden
        className={`fixed inset-0 z-40 bg-navy/60 backdrop-blur-[2px] transition-opacity motion-reduce:transition-none lg:hidden ${
          mobileOpen ? "opacity-100 duration-300" : "pointer-events-none opacity-0 duration-200"
        }`}
      />

      <aside
        inert={hidden}
        aria-label="Main navigation"
        className={`fixed inset-y-0 left-0 z-50 flex w-[min(85vw,18rem)] flex-col bg-navy text-white shadow-2xl transition-[translate,width] ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none lg:translate-x-0 lg:shadow-none lg:duration-300 ${
          mobileOpen ? "translate-x-0 duration-300" : "-translate-x-full duration-[250ms]"
        } ${rail ? "lg:w-[76px]" : "lg:w-[272px]"}`}
      >
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -bottom-32 -left-20 h-72 w-72 rounded-full bg-navy-light/30 blur-3xl" />
        </div>

        <div className={`relative flex h-16 shrink-0 items-center border-b border-white/10 ${rail ? "justify-center px-2" : "justify-between px-5"}`}>
          <Link href={homeFor(user.role)} onClick={onClose} className="flex items-center gap-3">
            {rail ? (
              <Logo variant="light" mark className="h-8 w-8 animate-fade-in" />
            ) : (
              <>
                <Logo variant="light" className="h-9 w-auto animate-fade-in" />
                {/* sits level with the "Crystal" wordmark, not the small line under it */}
                <span className="mb-2.5 border-l border-white/25 pl-3 text-[11px] leading-5 font-semibold tracking-[0.2em] text-white/75 uppercase">
                  People
                </span>
              </>
            )}
          </Link>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="flex h-10 w-10 items-center justify-center rounded-lg text-white/70 transition hover:bg-white/10 hover:text-white lg:hidden"
          >
            <Icon icon={faXmark} className="text-lg" />
          </button>
        </div>

        <nav className={`relative flex-1 px-3 py-5 ${rail ? "overflow-visible" : "scroll-thin overflow-y-auto"}`}>
          {!rail && (
            <p className="mb-2 px-3 text-[11px] font-semibold tracking-[0.14em] text-white/35 uppercase">Menu</p>
          )}
          <div className="space-y-1">
            {nav.map((entry, i) => (
              // on phones the items drift in one after another as the drawer opens
              <div
                key={entry.kind === "link" ? entry.href : entry.id}
                className={mobileOpen ? "animate-slide-in motion-reduce:animate-none" : undefined}
                style={mobileOpen ? { animationDelay: `${80 + i * 35}ms` } : undefined}
              >
                {entry.kind === "link" ? (
                  <NavSingle link={entry} rail={rail} active={active?.link.href === entry.href} onNavigate={onClose} />
                ) : (
                  <NavGroup
                    group={entry}
                    rail={rail}
                    open={openId === entry.id}
                    activeHref={active?.link.href ?? null}
                    onToggle={() => toggle(entry.id)}
                    onNavigate={onClose}
                  />
                )}
              </div>
            ))}
          </div>
        </nav>

        <div className={`relative shrink-0 border-t border-white/10 p-3 ${rail ? "flex flex-col items-center gap-2" : ""}`}>
          {rail ? (
            <>
              <span
                title={user.name}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-sky-400 to-navy-light text-xs font-semibold"
              >
                {initials(user.name)}
              </span>
              <button
                type="button"
                onClick={logOut}
                className="group/row relative flex h-10 w-10 items-center justify-center rounded-lg text-white/60 transition hover:bg-white/10 hover:text-white"
                aria-label="Log out"
              >
                <Icon icon={faRightFromBracket} />
                <RailTooltip label="Log out" show />
              </button>
            </>
          ) : (
            <div className="flex items-center gap-3 rounded-xl bg-white/5 p-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-sky-400 to-navy-light text-xs font-semibold">
                {initials(user.name)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{user.name}</p>
                <p className="truncate text-xs text-white/50 capitalize">
                  {user.role} · {user.department}
                </p>
              </div>
              <button
                type="button"
                onClick={logOut}
                aria-label="Log out"
                title="Log out"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white/60 transition hover:bg-white/10 hover:text-white"
              >
                <Icon icon={faRightFromBracket} />
              </button>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
