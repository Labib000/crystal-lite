"use client";

import { useState, type FormEvent } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Field";
import { Icon } from "@/components/ui/Icon";
import { SlideOver } from "@/components/ui/SlideOver";
import { badgeTones } from "@/components/ui/Badge";
import { api, ApiError } from "@/lib/api";
import { FLAG_TYPES, NOTE_MAX, type Employee, type FlagType } from "@/lib/team";
import { FLAG_META } from "./flags";

type Props = {
  open: boolean;
  onClose: () => void;
  session: number;
  employee: Employee | null;
  onSaved: (e: Employee, cleared: boolean) => void;
};

export function FlagForm({ open, onClose, session, employee, onSaved }: Props) {
  const [type, setType] = useState<FlagType | null>(employee?.flag_type ?? null);
  const [note, setNote] = useState(employee?.flag_note ?? "");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<"save" | "clear" | null>(null);

  const [seenSession, setSeenSession] = useState(session);
  if (seenSession !== session) {
    setSeenSession(session);
    setType(employee?.flag_type ?? null);
    setNote(employee?.flag_note ?? "");
    setError(null);
  }

  if (!employee) return <SlideOver open={false} onClose={onClose} title="Flag employee" />;

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!type) return setError("Pick a flag type.");
    setBusy("save");
    setError(null);
    try {
      const res = await api<{ employee: Employee }>(`/api/employees/${employee.id}/flag`, { method: "PUT", body: { type, note } });
      onSaved(res.employee, false);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong.");
    } finally {
      setBusy(null);
    }
  };

  const clear = async () => {
    setBusy("clear");
    try {
      const res = await api<{ employee: Employee }>(`/api/employees/${employee.id}/flag`, { method: "DELETE" });
      onSaved(res.employee, true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <SlideOver
      open={open}
      onClose={onClose}
      title={employee.flag_type ? "Update flag" : "Flag employee"}
      description={`A private marker on ${employee.name}. Only managers see it.`}
      footer={
        <>
          {employee.flag_type && (
            <Button type="button" variant="ghost" onClick={clear} loading={busy === "clear"} className="sm:mr-auto">
              Clear flag
            </Button>
          )}
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="flag-form" loading={busy === "save"}>
            Save flag
          </Button>
        </>
      }
    >
      <form id="flag-form" onSubmit={save} className="space-y-5">
        {error && <Alert tone="error">{error}</Alert>}
        <fieldset className="space-y-2">
          <legend className="mb-1.5 text-sm font-medium text-gray-700">Flag type</legend>
          {FLAG_TYPES.map((t) => {
            const meta = FLAG_META[t];
            const selected = type === t;
            return (
              <label
                key={t}
                className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition ${
                  selected ? "border-navy-light bg-navy/[0.03] ring-1 ring-navy-light" : "border-gray-200 hover:border-gray-300 hover:bg-gray-50"
                }`}
              >
                <input type="radio" name="flag" value={t} checked={selected} onChange={() => setType(t)} className="sr-only" />
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ring-1 ring-inset ${badgeTones[meta.tone]}`}>
                  <Icon icon={meta.icon} className="text-sm" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium text-gray-900">{meta.label}</span>
                  <span className="block text-xs text-gray-500">{meta.description}</span>
                </span>
                <span
                  className={`mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition ${
                    selected ? "border-navy-light bg-navy-light" : "border-gray-300"
                  }`}
                >
                  {selected && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                </span>
              </label>
            );
          })}
        </fieldset>
        <Textarea
          label="Note (optional)"
          value={note}
          onChange={(e) => setNote(e.target.value.slice(0, NOTE_MAX))}
          placeholder="What's behind this? e.g. Late three times in November."
          hint={`${note.length}/${NOTE_MAX}`}
        />
      </form>
    </SlideOver>
  );
}
