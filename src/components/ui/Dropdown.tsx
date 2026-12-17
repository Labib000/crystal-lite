"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import { faCheck, faChevronDown } from "@fortawesome/free-solid-svg-icons";
import { Icon } from "./Icon";
import { Portal } from "./Portal";

export type DropdownOption = {
  value: string;
  label: string;
  hint?: string;
  icon?: IconDefinition;
  divider?: boolean; // draw a line above this one
};

type Props = {
  value: string;
  onChange: (value: string) => void;
  options: DropdownOption[];
  label?: string; // visible label above (form fields)
  ariaLabel?: string; // label for filters that have no visible one
  placeholder?: string;
  icon?: IconDefinition;
  variant?: "field" | "bare";
  error?: string;
  className?: string;
  buttonClassName?: string;
};

type Position = { top: number; left: number; minWidth: number; maxWidth: number; upward: boolean; maxHeight: number };

// A styled stand-in for <select>. Native select lists are drawn by the OS and can't be themed.
export function Dropdown({
  value,
  onChange,
  options,
  label,
  ariaLabel,
  placeholder = "Choose…",
  icon,
  variant = "field",
  error,
  className = "",
  buttonClassName = "",
}: Props) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [pos, setPos] = useState<Position | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const typed = useRef({ text: "", at: 0 });

  const selectedIndex = options.findIndex((o) => o.value === value);
  const selected = options[selectedIndex];

  const place = useCallback(() => {
    const rect = trigger.current?.getBoundingClientRect();
    if (!rect) return;
    const below = window.innerHeight - rect.bottom - 12;
    const above = rect.top - 12;
    const wanted = Math.min(288, options.length * 44 + 12);
    const upward = below < wanted && above > below;
    const minWidth = Math.max(rect.width, 208);
    setPos({
      top: upward ? rect.top - 6 : rect.bottom + 6,
      // stay on screen if the list ends up wider than the button
      left: Math.max(8, Math.min(rect.left, window.innerWidth - minWidth - 8)),
      minWidth,
      maxWidth: window.innerWidth - 16,
      upward,
      maxHeight: Math.max(120, Math.min(288, upward ? above : below)),
    });
  }, [options.length]);

  function openList(at = selectedIndex) {
    place();
    setActive(at >= 0 ? at : 0);
    setOpen(true);
  }

  function close(focusTrigger = true) {
    setOpen(false);
    if (focusTrigger) trigger.current?.focus();
  }

  function choose(i: number) {
    const option = options[i];
    if (!option) return;
    onChange(option.value);
    close();
  }

  // keep it attached to the button while the page scrolls or resizes
  useLayoutEffect(() => {
    if (!open) return;
    const follow = (e: Event) => {
      if (panel.current?.contains(e.target as Node)) return;
      place();
    };
    window.addEventListener("scroll", follow, true);
    window.addEventListener("resize", place);
    return () => {
      window.removeEventListener("scroll", follow, true);
      window.removeEventListener("resize", place);
    };
  }, [open, place]);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!trigger.current?.contains(t) && !panel.current?.contains(t)) close(false);
    };
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, [open]);

  // keep the highlighted option in view
  useEffect(() => {
    if (open) panel.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  function onKey(e: KeyboardEvent) {
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
        e.preventDefault();
        openList();
      }
      return;
    }
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setActive((i) => Math.min(options.length - 1, i + 1));
        break;
      case "ArrowUp":
        e.preventDefault();
        setActive((i) => Math.max(0, i - 1));
        break;
      case "Home":
        e.preventDefault();
        setActive(0);
        break;
      case "End":
        e.preventDefault();
        setActive(options.length - 1);
        break;
      case "Enter":
      case " ":
        e.preventDefault();
        choose(active);
        break;
      case "Escape":
        // just close the list, not the slide-over or dialog it sits in
        e.preventDefault();
        e.stopPropagation();
        close();
        break;
      case "Tab":
        close(false);
        break;
      default:
        // type a few letters to jump, like a native select
        if (e.key.length === 1) {
          const now = Date.now();
          typed.current = { text: (now - typed.current.at < 600 ? typed.current.text : "") + e.key.toLowerCase(), at: now };
          const hit = options.findIndex((o) => o.label.toLowerCase().startsWith(typed.current.text));
          if (hit >= 0) setActive(hit);
        }
    }
  }

  const look =
    variant === "bare"
      ? "h-10 justify-center bg-transparent px-3 font-semibold text-gray-900 hover:bg-gray-50"
      : `h-[42px] rounded-lg border bg-white px-3 text-gray-900 shadow-sm hover:border-gray-400 ${
          error ? "border-red-400" : open ? "border-navy-light ring-2 ring-navy-light/20" : "border-gray-300"
        }`;

  const button = (
    <button
      ref={trigger}
      id={id}
      type="button"
      aria-haspopup="listbox"
      aria-expanded={open}
      aria-controls={`${id}-list`}
      aria-label={label ? undefined : ariaLabel}
      aria-labelledby={label ? `${id}-label ${id}` : undefined}
      aria-activedescendant={open && active >= 0 ? `${id}-opt-${active}` : undefined}
      aria-describedby={error ? `${id}-error` : undefined}
      onClick={() => (open ? close() : openList())}
      onKeyDown={onKey}
      className={`flex w-full items-center gap-2.5 text-left text-sm transition focus:outline-none focus-visible:ring-2 focus-visible:ring-navy-light/30 ${look} ${buttonClassName}`}
    >
      {(selected?.icon ?? icon) && <Icon icon={(selected?.icon ?? icon)!} className="shrink-0 text-xs text-gray-400" />}
      <span className={`min-w-0 truncate ${variant === "bare" ? "" : "flex-1"} ${selected ? "" : "text-gray-400"}`}>
        {selected?.label ?? placeholder}
      </span>
      <Icon icon={faChevronDown} className={`shrink-0 text-[10px] text-gray-400 transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
    </button>
  );

  return (
    <div className={className}>
      {label && (
        <label id={`${id}-label`} htmlFor={id} className="mb-1.5 block text-sm font-medium text-gray-700">
          {label}
        </label>
      )}
      {button}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-xs text-red-600">
          {error}
        </p>
      )}

      {pos && (
        <Portal>
          <div
            ref={panel}
            style={{
              position: "fixed",
              left: pos.left,
              minWidth: pos.minWidth,
              maxWidth: pos.maxWidth,
              maxHeight: pos.maxHeight,
              ...(pos.upward ? { bottom: window.innerHeight - pos.top } : { top: pos.top }),
            }}
            inert={!open}
            className={`z-[90] overflow-y-auto overscroll-contain rounded-xl bg-white p-1.5 shadow-xl ring-1 ring-black/5 transition duration-150 ease-out motion-reduce:transition-none ${
              pos.upward ? "origin-bottom" : "origin-top"
            } ${open ? "scale-100 opacity-100" : "pointer-events-none scale-95 opacity-0"}`}
          >
            <ul id={`${id}-list`} role="listbox" aria-labelledby={label ? `${id}-label` : undefined} aria-label={label ? undefined : ariaLabel}>
              {options.map((o, i) => {
                const isSelected = o.value === value;
                return (
                  <Option key={o.value} divider={o.divider && i > 0}>
                    <li
                      id={`${id}-opt-${i}`}
                      data-index={i}
                      role="option"
                      aria-selected={isSelected}
                      onPointerEnter={() => setActive(i)}
                      onClick={() => choose(i)}
                      className={`flex cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm transition-colors ${
                        i === active ? "bg-navy/5 text-navy" : "text-gray-700"
                      } ${isSelected ? "font-semibold text-navy" : ""}`}
                    >
                      {o.icon && <Icon icon={o.icon} className="shrink-0 text-xs text-navy-light" />}
                      <span className="min-w-0 flex-1 truncate whitespace-nowrap">{o.label}</span>
                      {o.hint && <span className="ml-2 shrink-0 text-xs font-normal text-gray-400">{o.hint}</span>}
                      <span className={`shrink-0 transition-opacity ${isSelected ? "opacity-100" : "opacity-0"}`}>
                        <Icon icon={faCheck} className="text-xs text-navy-light" />
                      </span>
                    </li>
                  </Option>
                );
              })}
            </ul>
          </div>
        </Portal>
      )}
    </div>
  );
}

function Option({ divider, children }: { divider?: boolean; children: ReactNode }) {
  return (
    <>
      {divider && <li role="presentation" className="mx-2 my-1 h-px bg-gray-100" />}
      {children}
    </>
  );
}
