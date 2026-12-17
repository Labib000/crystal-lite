"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { faChevronDown, faKey, faRightFromBracket } from "@fortawesome/free-solid-svg-icons";
import { Icon } from "@/components/ui/Icon";
import { useSession } from "@/components/RequireRole";
import { initials } from "./initials";
import { useLogout } from "./useLogout";

export function UserMenu() {
  const { user } = useSession();
  const logOut = useLogout();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex items-center gap-2.5 rounded-full p-1 transition hover:bg-gray-100 sm:rounded-xl sm:pr-3"
      >
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-navy-light to-navy text-xs font-semibold text-white">
          {initials(user.name)}
        </span>
        <span className="hidden min-w-0 text-left sm:block">
          <span className="block max-w-[10rem] truncate text-sm font-medium text-gray-900">{user.name}</span>
          <span className="block text-xs text-gray-500 capitalize">{user.role}</span>
        </span>
        {/* show/hide goes on the span - font awesome's own css wins over tailwind on the svg */}
        <span className="hidden sm:block">
          <Icon
            icon={faChevronDown}
            className={`text-[10px] text-gray-400 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
          />
        </span>
      </button>

      <div
        role="menu"
        inert={!open}
        className={`absolute top-full right-0 z-40 mt-2 w-64 origin-top-right overflow-hidden rounded-xl bg-white shadow-xl ring-1 ring-black/5 transition duration-200 ease-out motion-reduce:transition-none ${
          open ? "scale-100 opacity-100" : "pointer-events-none scale-95 opacity-0"
        }`}
      >
        <div className="border-b border-gray-100 px-4 py-3.5">
          <p className="truncate text-sm font-semibold text-gray-900">{user.name}</p>
          <p className="truncate text-xs text-gray-500">{user.email ?? user.department}</p>
          <span className="mt-2 inline-flex rounded-full bg-navy/5 px-2 py-0.5 text-[11px] font-medium text-navy-light capitalize">
            {user.role} · {user.department}
          </span>
        </div>
        <div className="p-1.5">
          <Link
            href="/account/password"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-gray-700 transition hover:bg-gray-50"
          >
            <Icon icon={faKey} className="text-gray-400" />
            Change password
          </Link>
          <button
            type="button"
            role="menuitem"
            onClick={logOut}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-red-700 transition hover:bg-red-50"
          >
            <Icon icon={faRightFromBracket} className="text-red-400" />
            Log out
          </button>
        </div>
      </div>
    </div>
  );
}
