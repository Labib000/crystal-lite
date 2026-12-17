"use client";

import { useState } from "react";
import { faCircleCheck, faEnvelope, faKey } from "@fortawesome/free-solid-svg-icons";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Icon } from "@/components/ui/Icon";
import { api, ApiError } from "@/lib/api";
import type { Employee } from "@/lib/team";
import { TempPassword } from "./TempPassword";

type Props = { open: boolean; onClose: () => void; session: number; employee: Employee | null; onDone: () => void };
type Result = { temp_password?: string; sent_to?: string };

export function ResetPasswordDialog({ open, onClose, session, employee, onDone }: Props) {
  const [mode, setMode] = useState<"email" | "temporary">("email");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);

  const [seenSession, setSeenSession] = useState(session);
  if (seenSession !== session) {
    setSeenSession(session);
    setMode(employee?.email ? "email" : "temporary");
    setError(null);
    setResult(null);
  }

  const reset = async () => {
    if (!employee) return;
    setBusy(true);
    setError(null);
    try {
      setResult(await api<Result>(`/api/employees/${employee.id}/password`, { body: { mode } }));
      onDone();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  };

  const options = [
    {
      value: "email" as const,
      icon: faEnvelope,
      title: "Email a reset link",
      text: employee?.email ? `Sends a link to ${employee.email}. It works for 30 minutes.` : "No email on file for them.",
      disabled: !employee?.email,
    },
    {
      value: "temporary" as const,
      icon: faKey,
      title: "Set a temporary password",
      text: "You'll see it once and pass it on. They must change it when they sign in.",
      disabled: false,
    },
  ];

  if (result) {
    return (
      <Dialog
        open={open}
        onClose={onClose}
        title={result.temp_password ? "Temporary password set" : "Reset link sent"}
        icon={faCircleCheck}
        tone="success"
        footer={<Button onClick={onClose}>Done</Button>}
      >
        {result.temp_password ? (
          <>
            <p>Give this to {employee?.name}. Their old password and sessions no longer work.</p>
            <TempPassword value={result.temp_password} />
          </>
        ) : (
          <p>
            We emailed a reset link to <strong className="text-gray-900">{result.sent_to}</strong>. It expires in 30 minutes.
          </p>
        )}
      </Dialog>
    );
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={`Reset ${employee?.name ?? ""}'s password`}
      icon={faKey}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={reset} loading={busy}>
            {mode === "email" ? "Send link" : "Set password"}
          </Button>
        </>
      }
    >
      <p>This also unlocks their account if it&apos;s locked.</p>
      <div className="mt-4 space-y-2">
        {options.map((o) => (
          <label
            key={o.value}
            className={`flex items-start gap-3 rounded-xl border p-3 transition ${
              o.disabled
                ? "cursor-not-allowed border-gray-200 opacity-50"
                : mode === o.value
                  ? "cursor-pointer border-navy-light bg-navy/[0.03] ring-1 ring-navy-light"
                  : "cursor-pointer border-gray-200 hover:bg-gray-50"
            }`}
          >
            <input
              type="radio"
              name="reset-mode"
              className="sr-only"
              checked={mode === o.value}
              disabled={o.disabled}
              onChange={() => setMode(o.value)}
            />
            <Icon icon={o.icon} className="mt-0.5 text-navy-light" />
            <span>
              <span className="block font-medium text-gray-900">{o.title}</span>
              <span className="block text-xs text-gray-500">{o.text}</span>
            </span>
          </label>
        ))}
      </div>
      {error && (
        <div className="mt-4">
          <Alert tone="error">{error}</Alert>
        </div>
      )}
    </Dialog>
  );
}
