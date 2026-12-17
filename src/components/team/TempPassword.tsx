"use client";

import { useState } from "react";
import { faCheck, faCopy } from "@fortawesome/free-solid-svg-icons";
import { Icon } from "@/components/ui/Icon";

export function TempPassword({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard needs https or localhost - the text is selectable anyway
    }
  }

  return (
    <div className="mt-3">
      <div className="flex items-center gap-2 rounded-lg border border-dashed border-navy-light/40 bg-navy/5 p-2 pl-3.5">
        <code className="flex-1 font-mono text-base font-semibold tracking-wide text-navy select-all">{value}</code>
        <button
          type="button"
          onClick={copy}
          className="inline-flex h-9 items-center gap-1.5 rounded-md bg-white px-3 text-xs font-medium text-navy shadow-sm ring-1 ring-gray-200 transition hover:bg-gray-50"
        >
          <Icon icon={copied ? faCheck : faCopy} className={copied ? "text-green-600" : ""} />
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <p className="mt-2 text-xs text-gray-500">
        This won&apos;t be shown again. They&apos;ll be asked to choose their own password when they sign in.
      </p>
    </div>
  );
}
