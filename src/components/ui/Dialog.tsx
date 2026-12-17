"use client";

import type { ReactNode } from "react";
import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import { Icon } from "./Icon";
import { Portal } from "./Portal";
import { useOverlay } from "./useOverlay";

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  icon?: IconDefinition;
  tone?: "default" | "danger" | "success";
  children: ReactNode;
  footer?: ReactNode;
};

const toneClass = {
  default: "bg-navy/5 text-navy-light",
  danger: "bg-red-50 text-red-600",
  success: "bg-green-50 text-green-600",
};

export function Dialog({ open, onClose, title, icon, tone = "default", children, footer }: Props) {
  useOverlay(open, onClose);

  return (
    <Portal>
      <div
        className={`fixed inset-0 z-[70] flex items-end justify-center p-0 sm:items-center sm:p-4 ${open ? "" : "pointer-events-none"}`}
        inert={!open}
      >
        <div
          onClick={onClose}
          aria-hidden
          className={`absolute inset-0 bg-navy/40 backdrop-blur-[2px] transition-opacity duration-200 ${open ? "opacity-100" : "opacity-0"}`}
        />
        <section
          role="dialog"
          aria-modal="true"
          aria-label={title}
          className={`relative w-full rounded-t-2xl bg-white shadow-2xl transition duration-200 ease-out motion-reduce:transition-none sm:max-w-md sm:rounded-2xl ${
            open ? "translate-y-0 opacity-100 sm:scale-100" : "translate-y-4 opacity-0 sm:translate-y-0 sm:scale-95"
          }`}
        >
          <div className="flex gap-4 px-5 pt-5 pb-4 sm:px-6 sm:pt-6">
            {icon && (
              <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${toneClass[tone]}`}>
                <Icon icon={icon} />
              </span>
            )}
            <div className="min-w-0 flex-1">
              <h2 className="text-base font-semibold text-gray-900">{title}</h2>
              <div className="mt-2 text-sm text-gray-600">{children}</div>
            </div>
          </div>
          {footer && (
            <footer className="flex flex-col-reverse gap-2 rounded-b-2xl border-t border-gray-100 bg-gray-50/80 px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
              {footer}
            </footer>
          )}
        </section>
      </div>
    </Portal>
  );
}
