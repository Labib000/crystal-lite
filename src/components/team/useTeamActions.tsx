"use client";

import { useCallback, useState } from "react";
import { faBoxArchive, faCircleCheck, faClipboardCheck, faFlag, faKey, faLockOpen, faPen, faRotateLeft, faTrash, faUser } from "@fortawesome/free-solid-svg-icons";
import { useRouter } from "next/navigation";
import { useSession } from "@/components/RequireRole";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import type { MenuItem } from "@/components/ui/Menu";
import { useToast } from "@/components/ui/Toast";
import { api, ApiError } from "@/lib/api";
import type { Employee } from "@/lib/team";
import { DeleteDialog } from "./DeleteDialog";
import { EmployeeForm } from "./EmployeeForm";
import { FlagForm } from "./FlagForm";
import { ResetPasswordDialog } from "./ResetPasswordDialog";
import { TempPassword } from "./TempPassword";

type Kind = "add" | "edit" | "flag" | "reset" | "archive" | "delete" | "added";

type Options = {
  departments: string[];
  takenUsernames: string[];
  onChanged: () => void;
  onDeleted?: () => void;
  showProfileLink?: boolean;
};

// Every team action and its dialog, so the list and the profile page behave the same.
export function useTeamActions({ departments, takenUsernames, onChanged, onDeleted, showProfileLink = true }: Options) {
  const { user } = useSession();
  const router = useRouter();
  const toast = useToast();

  const [kind, setKind] = useState<Kind | null>(null);
  // the target stays put after closing, so the panel can animate out with its content
  const [target, setTarget] = useState<Employee | null>(null);
  const [session, setSession] = useState(0);
  const [added, setAdded] = useState<{ employee: Employee; password: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const open = useCallback((next: Kind, employee: Employee | null) => {
    setTarget(employee);
    setKind(next);
    setSession((s) => s + 1);
  }, []);
  const close = useCallback(() => setKind(null), []);

  const quick = async (path: string, body: unknown, message: string) => {
    try {
      await api(path, { body });
      toast(message);
      onChanged();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Something went wrong.", "error");
    }
  };

  const archive = async () => {
    if (!target) return;
    setBusy(true);
    try {
      await api(`/api/employees/${target.id}/status`, { body: { status: "archived" } });
      toast(`${target.name} archived. You can restore them from Archived.`);
      close();
      onChanged();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Something went wrong.", "error");
    } finally {
      setBusy(false);
    }
  };

  function menuFor(e: Employee): MenuItem[] {
    const isMe = e.id === user.id;
    if (e.status === "archived") {
      return [
        { label: "Restore", icon: faRotateLeft, onSelect: () => quick(`/api/employees/${e.id}/status`, { status: "active" }, `${e.name} is back on the team.`) },
        { label: "Delete…", icon: faTrash, danger: true, onSelect: () => open("delete", e) },
      ];
    }
    const items: MenuItem[] = [];
    if (showProfileLink) items.push({ label: "View profile", icon: faUser, onSelect: () => router.push(`/manager/team/${e.id}`) });
    if (!isMe && e.role === "employee") {
      items.push({
        label: e.reviewed_this_month ? "Edit this month's review" : "Review this month",
        icon: faClipboardCheck,
        onSelect: () => router.push(`/manager/reviews/${e.id}`),
      });
    }
    items.push(
      { label: "Edit details", icon: faPen, onSelect: () => open("edit", e) },
      { label: e.flag_type ? "Change flag" : "Flag…", icon: faFlag, onSelect: () => open("flag", e) },
      { label: "Reset password", icon: faKey, onSelect: () => open("reset", e) },
    );
    if (e.locked) {
      items.push({ label: "Unlock account", icon: faLockOpen, onSelect: () => quick(`/api/employees/${e.id}/unlock`, {}, `${e.name} can sign in again.`) });
    }
    if (!isMe) {
      items.push(
        "divider",
        { label: "Archive", icon: faBoxArchive, onSelect: () => open("archive", e) },
        { label: "Delete…", icon: faTrash, danger: true, onSelect: () => open("delete", e) },
      );
    }
    return items;
  }

  const dialogs = (
    <>
      <EmployeeForm
        open={kind === "add" || kind === "edit"}
        onClose={close}
        session={session}
        employee={kind === "add" ? null : target}
        departments={departments}
        takenUsernames={takenUsernames}
        isSelf={target?.id === user.id && kind === "edit"}
        onSaved={(result) => {
          onChanged();
          if (result.temp_password) {
            setAdded({ employee: result.employee, password: result.temp_password });
            setKind("added");
          } else {
            close();
            toast(`Saved changes to ${result.employee.name}.`);
          }
        }}
      />

      <Dialog
        open={kind === "added"}
        onClose={close}
        title={`${added?.employee.name ?? ""} has been added`}
        icon={faCircleCheck}
        tone="success"
        footer={<Button onClick={close}>Done</Button>}
      >
        <p>
          They sign in as <strong className="text-gray-900">{added?.employee.username}</strong> with this temporary password:
        </p>
        {added && <TempPassword value={added.password} />}
      </Dialog>

      <FlagForm
        open={kind === "flag"}
        onClose={close}
        session={session}
        employee={target}
        onSaved={(e, cleared) => {
          close();
          onChanged();
          toast(cleared ? `Flag cleared for ${e.name}.` : `${e.name} flagged.`);
        }}
      />

      <ResetPasswordDialog open={kind === "reset"} onClose={close} session={session} employee={target} onDone={onChanged} />

      <Dialog
        open={kind === "archive"}
        onClose={close}
        title={`Archive ${target?.name ?? ""}?`}
        icon={faBoxArchive}
        footer={
          <>
            <Button variant="secondary" onClick={close}>
              Cancel
            </Button>
            <Button onClick={archive} loading={busy}>
              Archive
            </Button>
          </>
        }
      >
        <ul className="list-disc space-y-1 pl-4">
          <li>They&apos;re signed out and can&apos;t sign in.</li>
          <li>They drop off the team list and monthly reviews.</li>
          <li>All their reviews are kept, and you can restore them any time.</li>
        </ul>
      </Dialog>

      <DeleteDialog
        open={kind === "delete"}
        onClose={close}
        session={session}
        employee={target}
        onArchiveInstead={() => setKind("archive")}
        onDeleted={(e) => {
          close();
          toast(`${e.name} was deleted.`);
          if (onDeleted) onDeleted();
          else onChanged();
        }}
      />
    </>
  );

  return { menuFor, openAdd: () => open("add", null), openAction: open, dialogs };
}
