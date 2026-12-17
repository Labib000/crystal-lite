"use client";

import type { ReactNode } from "react";
import { faXmark } from "@fortawesome/free-solid-svg-icons";
import { Icon } from "./Icon";
import { Portal } from "./Portal";
import { useOverlay } from "./useOverlay";

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children?: ReactNode;
  footer?: ReactNode;
};

export function SlideOver({ open, onClose, title, description, children, footer }: Props) {
  useOverlay(open, onClose);

  return (
    <Portal>
      <div className={`fixed inset-0 z-[60] ${open ? "" : "pointer-events-none"}`} inert={!open}>
        <div
          onClick={onClose}
          aria-hidden
          className={`absolute inset-0 bg-navy/40 backdrop-blur-[2px] transition-opacity duration-300 motion-reduce:transition-none ${
            open ? "opacity-100" : "opacity-0"
          }`}
        />
        <section
          role="dialog"
          aria-modal="true"
          aria-label={title}
          className={`absolute inset-y-0 right-0 flex w-full flex-col bg-white shadow-2xl transition-transform duration-300 ease-out motion-reduce:transition-none sm:max-w-md ${
            open ? "translate-x-0" : "translate-x-full"
          }`}
        >
          <header className="flex items-start gap-3 border-b border-gray-100 px-5 py-4 sm:px-6">
            <div className="min-w-0 flex-1">
              <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
              {description && <p className="mt-0.5 text-sm text-gray-500">{description}</p>}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="-mr-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
            >
              <Icon icon={faXmark} className="text-lg" />
            </button>
          </header>
          <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
          {footer && (
            <footer className="flex flex-col-reverse gap-2 border-t border-gray-100 bg-gray-50/80 px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
              {footer}
            </footer>
          )}
        </section>
      </div>
    </Portal>
  );
}
