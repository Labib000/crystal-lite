"use client";

import { useState } from "react";
import { faTrash } from "@fortawesome/free-solid-svg-icons";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Field } from "@/components/ui/Field";
import { api, ApiError } from "@/lib/api";
import type { Employee } from "@/lib/team";

type Props = {
  open: boolean;
  onClose: () => void;
  session: number;
  employee: Employee | null;
  onDeleted: (e: Employee) => void;
  onArchiveInstead: () => void;
};

export function DeleteDialog({ open, onClose, session, employee, onDeleted, onArchiveInstead }: Props) {
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [seenSession, setSeenSession] = useState(session);
  if (seenSession !== session) {
    setSeenSession(session);
    setTyped("");
    setError(null);
  }

  const matches = !!employee && typed.trim() === employee.name;

  const remove = async () => {
    if (!employee || !matches) return;
    setBusy(true);
    setError(null);
    try {
      await api(`/api/employees/${employee.id}`, { method: "DELETE", body: { confirm_name: typed.trim() } });
      onDeleted(employee);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={`Delete ${employee?.name ?? ""} permanently?`}
      icon={faTrash}
      tone="danger"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="danger" onClick={remove} disabled={!matches} loading={busy}>
            Delete for good
          </Button>
        </>
      }
    >
      <p>
        This removes them and <strong className="text-gray-900">all {employee?.review_count ?? 0} of their reviews and goals</strong>. It
        can&apos;t be undone.
      </p>
      {employee?.status === "active" && (
        <p className="mt-2">
          If they&apos;ve just left the team,{" "}
          <button type="button" onClick={onArchiveInstead} className="font-medium text-navy-light underline underline-offset-2 hover:text-navy">
            archive them instead
          </button>{" "}
          - their history is kept and you can restore them later.
        </p>
      )}
      <div className="mt-4">
        <Field
          label={`Type "${employee?.name ?? ""}" to confirm`}
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          autoComplete="off"
          spellCheck={false}
        />
      </div>
      {error && (
        <div className="mt-3">
          <Alert tone="error">{error}</Alert>
        </div>
      )}
    </Dialog>
  );
}
