"use client";

import { useEffect, useRef, useState } from "react";
import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import { faEllipsisVertical } from "@fortawesome/free-solid-svg-icons";
import { Icon } from "./Icon";

export type MenuItem = { label: string; icon: IconDefinition; onSelect: () => void; danger?: boolean } | "divider";

export function Menu({ items: raw, label = "More actions" }: { items: MenuItem[]; label?: string }) {
  const [open, setOpen] = useState(false);
  const [upward, setUpward] = useState(false);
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

  // no dividers at the edges or doubled up
  const items = raw.filter((item, i) => item !== "divider" || (i > 0 && i < raw.length - 1 && raw[i - 1] !== "divider"));
  while (items[0] === "divider") items.shift();

  function toggle() {
    // open upwards when we're near the bottom of the screen
    const rect = ref.current?.getBoundingClientRect();
    setUpward(!!rect && rect.bottom > window.innerHeight - 260);
    setOpen((o) => !o);
  }

  if (!items.length) return null;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={toggle}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex h-10 w-10 items-center justify-center rounded-lg text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
      >
        <Icon icon={faEllipsisVertical} />
      </button>
      <div
        role="menu"
        inert={!open}
        className={`absolute right-0 z-30 w-52 rounded-xl bg-white p-1.5 shadow-xl ring-1 ring-black/5 transition duration-150 ease-out motion-reduce:transition-none ${
          upward ? "bottom-full mb-1 origin-bottom-right" : "top-full mt-1 origin-top-right"
        } ${open ? "scale-100 opacity-100" : "pointer-events-none scale-95 opacity-0"}`}
      >
        {items.map((item, i) =>
          item === "divider" ? (
            <div key={`d${i}`} className="my-1 h-px bg-gray-100" />
          ) : (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                item.onSelect();
              }}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition ${
                item.danger ? "text-red-700 hover:bg-red-50" : "text-gray-700 hover:bg-gray-50"
              }`}
            >
              <Icon icon={item.icon} className={item.danger ? "text-red-400" : "text-gray-400"} />
              {item.label}
            </button>
          ),
        )}
      </div>
    </div>
  );
}
