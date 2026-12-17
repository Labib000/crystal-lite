"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import {
  faArrowLeft,
  faBoxArchive,
  faClipboardCheck,
  faCircleExclamation,
  faFlag,
  faKey,
  faLock,
  faPen,
  faUserSlash,
} from "@fortawesome/free-solid-svg-icons";
import { useSession } from "@/components/RequireRole";
import { ReviewTimeline } from "@/components/reviews/ReviewTimeline";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Icon } from "@/components/ui/Icon";
import { Menu } from "@/components/ui/Menu";
import { Skeleton } from "@/components/ui/Skeleton";
import { api } from "@/lib/api";
import type { Employee } from "@/lib/team";
import { Avatar, FlagBadge, formatDate, LockedBadge, MonthStatus, RoleBadge, Score } from "./bits";
import { FLAG_META } from "./flags";
import { useTeamActions } from "./useTeamActions";

// already shown as buttons in the header, so leave them out of the ⋮ menu
const BUTTONS = ["Edit details", "Flag…", "Change flag", "Reset password", "Review this month", "Edit this month's review"];

export function EmployeeProfile() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useSession();
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [departments, setDepartments] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let live = true;
    Promise.all([
      api<{ employee: Employee }>(`/api/employees/${id}`),
      api<{ departments: string[] }>("/api/employees?status=active"),
    ])
      .then(([one, list]) => {
        if (!live) return;
        setEmployee(one.employee);
        setDepartments(list.departments);
      })
      .catch((err: Error) => live && setError(err.message));
    return () => {
      live = false;
    };
  }, [id, version]);

  const actions = useTeamActions({
    departments,
    takenUsernames: [],
    onChanged: () => setVersion((v) => v + 1),
    onDeleted: () => router.replace("/manager/team"),
    showProfileLink: false,
  });

  const back = (
    <Link href={employee?.status === "archived" ? "/manager/team/archived" : "/manager/team"} className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-gray-500 transition hover:text-navy">
      <Icon icon={faArrowLeft} className="text-xs" />
      {employee?.status === "archived" ? "Back to archived" : "Back to team"}
    </Link>
  );

  if (error) {
    return (
      <>
        {back}
        <EmptyState icon={faCircleExclamation} title="Couldn't open this profile">
          {error}
        </EmptyState>
      </>
    );
  }

  if (!employee) {
    return (
      <>
        {back}
        <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-200">
          <div className="flex items-center gap-4">
            <Skeleton className="h-16 w-16 rounded-full" />
            <div className="space-y-2">
              <Skeleton className="h-5 w-48" />
              <Skeleton className="h-3.5 w-32" />
            </div>
          </div>
        </div>
        <div className="mt-5 grid gap-5 md:grid-cols-2">
          <Skeleton className="h-44 rounded-2xl" />
          <Skeleton className="h-44 rounded-2xl" />
        </div>
      </>
    );
  }

  const e = employee;
  const archived = e.status === "archived";
  const isMe = e.id === user.id;

  return (
    <>
      {back}

      <section className="relative rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-200 sm:p-6">
        <div className="absolute top-3 right-3">
          <Menu items={archived ? actions.menuFor(e) : actions.menuFor(e).filter((i) => i === "divider" || !BUTTONS.includes(i.label))} />
        </div>
        <div className="flex flex-col gap-5 md:flex-row md:items-center md:pr-12">
          <div className="flex min-w-0 flex-1 items-center gap-4 pr-10 md:pr-0">
            <Avatar id={e.id} name={e.name} size="lg" />
            <div className="min-w-0">
              <h1 className="truncate text-xl font-bold tracking-tight text-navy sm:text-2xl">{e.name}</h1>
              <p className="mt-0.5 truncate text-sm text-gray-500">
                @{e.username} · {e.department}
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <RoleBadge role={e.role} />
                {archived ? <Badge tone="gray" icon={faUserSlash}>Archived</Badge> : <Badge tone="green">Active</Badge>}
                <FlagBadge type={e.flag_type} />
                <LockedBadge locked={e.locked} />
                {isMe && <Badge tone="navy">You</Badge>}
              </div>
            </div>
          </div>
          {!archived && (
            <div className={`grid gap-2 md:flex ${isMe ? "grid-cols-3" : "grid-cols-2 sm:grid-cols-4"}`}>
              {!isMe && (
                <Link
                  href={`/manager/reviews/${e.id}`}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-navy px-2 py-2.5 text-sm font-semibold whitespace-nowrap text-white shadow-sm transition-colors hover:bg-navy-light sm:px-4"
                >
                  <span className="hidden sm:inline">
                    <Icon icon={faClipboardCheck} className="text-xs" />
                  </span>
                  {e.reviewed_this_month ? "Edit review" : "Review"}
                </Link>
              )}
              <ActionButton icon={faPen} onClick={() => actions.openAction("edit", e)} label="Edit" />
              <ActionButton icon={faFlag} onClick={() => actions.openAction("flag", e)} label={e.flag_type ? "Change flag" : "Flag"} short="Flag" />
              <ActionButton icon={faKey} onClick={() => actions.openAction("reset", e)} label="Reset password" short="Password" />
            </div>
          )}
        </div>
      </section>

      {archived && (
        <div className="mt-5">
          <Alert tone="warning">
            Archived on {formatDate(e.archived_at)}. They can&apos;t sign in. Restore them from the menu to bring them back.
          </Alert>
        </div>
      )}
      {e.locked && !archived && (
        <div className="mt-5">
          <Alert tone="error">
            <Icon icon={faLock} className="mr-1.5" />
            Locked after too many wrong passwords. Unlock it from the menu, or reset their password.
          </Alert>
        </div>
      )}

      <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
        <Card title="Details">
          <Row label="Username">@{e.username}</Row>
          <Row label="Email">{e.email ?? <span className="text-gray-400">Not set</span>}</Row>
          <Row label="Department">{e.department}</Row>
          <Row label="Role">
            <span className="capitalize">{e.role}</span>
          </Row>
          <Row label="Joined">{formatDate(e.created_at)}</Row>
        </Card>

        <Card title="Account">
          <Row label="Status">{archived ? "Archived" : e.locked ? <span className="text-red-600">Locked</span> : "Can sign in"}</Row>
          <Row label="Password">
            {e.must_change_password ? <span className="text-amber-700">Temporary - must change on next sign-in</span> : "Set by them"}
          </Row>
          <Row label="Last changed">{formatDate(e.password_changed_at)}</Row>
        </Card>

        <Card title="Flag">
          {e.flag_type ? (
            <div className="space-y-3 py-1">
              <div className="flex items-center gap-2">
                <FlagBadge type={e.flag_type} />
                <span className="text-xs text-gray-500">{FLAG_META[e.flag_type].description}</span>
              </div>
              <p className="text-sm text-gray-700">{e.flag_note || <span className="text-gray-400">No note added.</span>}</p>
              <p className="text-xs text-gray-500">
                Set {formatDate(e.flagged_at)}
                {e.flagged_by_name && ` by ${e.flagged_by_name}`}
              </p>
            </div>
          ) : (
            <p className="py-1 text-sm text-gray-500">
              Not flagged.{" "}
              {!archived && (
                <button type="button" onClick={() => actions.openAction("flag", e)} className="font-medium text-navy-light hover:underline">
                  Add a flag
                </button>
              )}
            </p>
          )}
        </Card>

        <Card title="Reviews">
          <Row label="On file">{e.review_count}</Row>
          <Row label="Latest score">
            <Score employee={e} />
          </Row>
          <Row label="This month">{archived ? "—" : <MonthStatus done={e.reviewed_this_month} />}</Row>
          {!archived && !isMe && (
            <Link
              href={`/manager/reviews/${e.id}`}
              className="mt-3 flex items-center justify-center gap-2 rounded-lg bg-gray-50 px-3 py-2.5 text-sm font-medium text-navy-light transition hover:bg-navy/5"
            >
              <Icon icon={faClipboardCheck} className="text-xs" />
              {e.reviewed_this_month ? "Edit this month's review" : "Write this month's review"}
            </Link>
          )}
        </Card>
      </div>

      <div className="mt-5">
        <ReviewTimeline employeeId={e.id} refreshKey={version} />
      </div>

      {!archived && !isMe && (
        <p className="mt-6 text-center text-xs text-gray-400">
          <Icon icon={faBoxArchive} className="mr-1" />
          Archive or delete them from the ⋮ menu.
        </p>
      )}

      {actions.dialogs}
    </>
  );
}

function ActionButton({ icon, label, short, onClick }: { icon: IconDefinition; label: string; short?: string; onClick: () => void }) {
  return (
    <Button variant="secondary" onClick={onClick} className="px-2 whitespace-nowrap sm:px-4">
      {/* wrapped: font awesome's css beats tailwind's display classes on the svg itself */}
      <span className="hidden sm:inline">
        <Icon icon={icon} className="text-xs" />
      </span>
      <span className="sm:hidden">{short ?? label}</span>
      <span className="hidden sm:inline">{label}</span>
    </Button>
  );
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-200">
      <h2 className="mb-2 text-sm font-semibold text-gray-900">{title}</h2>
      <dl className="divide-y divide-gray-100">{children}</dl>
    </section>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5 text-sm">
      <dt className="shrink-0 text-gray-500">{label}</dt>
      <dd className="min-w-0 text-right break-words text-gray-900">{children}</dd>
    </div>
  );
}
