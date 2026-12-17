import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import type { ReactNode } from "react";
import { Icon } from "./Icon";

export function EmptyState({ icon, title, children }: { icon: IconDefinition; title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-14 text-center sm:py-20">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-navy/5 text-xl text-navy-light">
        <Icon icon={icon} />
      </span>
      <h2 className="mt-4 text-base font-semibold text-gray-900">{title}</h2>
      {children && <p className="mt-1.5 max-w-sm text-sm text-gray-500">{children}</p>}
    </div>
  );
}
