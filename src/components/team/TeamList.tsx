"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { faBoxArchive, faBuilding, faCircleExclamation, faFilterCircleXmark, faFlag, faMagnifyingGlass, faUserPlus, faUsers } from "@fortawesome/free-solid-svg-icons";
import { Button } from "@/components/ui/Button";
import { Dropdown } from "@/components/ui/Dropdown";
import { EmptyState } from "@/components/ui/EmptyState";
import { inputClass } from "@/components/ui/Field";
import { Icon } from "@/components/ui/Icon";
import { Menu } from "@/components/ui/Menu";
import { PageHeader } from "@/components/ui/PageHeader";
import { Pagination } from "@/components/ui/Pagination";
import { usePage } from "@/components/ui/usePage";
import { Skeleton } from "@/components/ui/Skeleton";
import { FLAG_TYPES, type Employee, type FlagType } from "@/lib/team";
import { Avatar, FlagBadge, formatDate, LockedBadge, MonthStatus, RoleBadge, Score } from "./bits";
import { FLAG_META } from "./flags";
import { useEmployees } from "./useEmployees";
import { useTeamActions } from "./useTeamActions";

type View = "active" | "flagged" | "archived";

const COPY: Record<View, { title: string; description: string }> = {
  active: { title: "Employees", description: "Everyone on the team. Add people, keep details up to date and flag anyone who needs a closer look." },
  flagged: { title: "Flagged", description: "People you've marked for attention, grouped by flag." },
  archived: { title: "Archived", description: "People who've left. Their history is kept, and you can restore them any time." },
};

export function TeamList({ view }: { view: View }) {
  const { employees, departments, error, reload, retry } = useEmployees(view === "archived" ? "archived" : "active");
  const [query, setQuery] = useState("");
  const [department, setDepartment] = useState("");
  const [flag, setFlag] = useState<FlagType | "">("");

  const actions = useTeamActions({
    departments,
    takenUsernames: employees?.map((e) => e.username) ?? [],
    onChanged: reload,
  });

  const filtered = useMemo(() => {
    if (!employees) return null;
    const q = query.trim().toLowerCase();
    return employees.filter(
      (e) =>
        (view !== "flagged" || e.flag_type) &&
        (!q || e.name.toLowerCase().includes(q) || e.username.includes(q) || (e.email ?? "").includes(q)) &&
        (!department || e.department === department) &&
        (!flag || e.flag_type === flag),
    );
  }, [employees, query, department, flag, view]);

  // flagged view pages through the list in flag order, so each page's groups stay tidy
  const ordered = useMemo(
    () =>
      filtered && view === "flagged"
        ? [...filtered].sort((a, b) => FLAG_TYPES.indexOf(a.flag_type!) - FLAG_TYPES.indexOf(b.flag_type!))
        : filtered,
    [filtered, view],
  );

  const paging = usePage(ordered?.length ?? 0);
  const listTop = useRef<HTMLDivElement>(null);
  const pageItems = ordered ? paging.slice(ordered) : null;

  const goToPage = (next: number) => {
    paging.setPage(next);
    listTop.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  // any filter change starts again from page 1
  const filterBy = <T,>(set: (v: T) => void) => (value: T) => {
    set(value);
    if (paging.page !== 1) paging.setPage(1);
  };
  const changeQuery = filterBy(setQuery);
  const changeDepartment = filterBy(setDepartment);
  const changeFlag = filterBy(setFlag);

  const filtersOn = !!(query || department || flag);
  const clearFilters = () => {
    setQuery("");
    setDepartment("");
    setFlag("");
    if (paging.page !== 1) paging.setPage(1);
  };

  return (
    <>
      <PageHeader
        title={COPY[view].title}
        description={COPY[view].description}
        actions={
          view === "active" && (
            <Button onClick={actions.openAdd} className="w-full sm:w-auto">
              <Icon icon={faUserPlus} />
              Add employee
            </Button>
          )
        }
      />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="relative min-w-0 sm:w-72">
          <Icon icon={faMagnifyingGlass} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-gray-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => changeQuery(e.target.value)}
            placeholder="Search name, username or email"
            aria-label="Search people"
            className={`${inputClass} pl-9`}
          />
        </div>
        <Dropdown
          ariaLabel="Department"
          value={department}
          onChange={changeDepartment}
          icon={faBuilding}
          className="sm:w-52"
          options={[
            { value: "", label: "All departments" },
            ...departments.map((d) => ({ value: d, label: d, hint: String(employees?.filter((e) => e.department === d).length ?? "") })),
          ]}
        />
        {filtered && (
          <p className="text-sm text-gray-500 sm:ml-auto">
            {filtered.length} {filtered.length === 1 ? "person" : "people"}
            {filtersOn && employees && ` of ${view === "flagged" ? employees.filter((e) => e.flag_type).length : employees.length}`}
          </p>
        )}
      </div>

      {view === "active" && (
        <div className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
          <Chip active={!flag} onClick={() => changeFlag("")}>
            Everyone
          </Chip>
          {FLAG_TYPES.map((t) => (
            <Chip key={t} active={flag === t} onClick={() => changeFlag(flag === t ? "" : t)}>
              <Icon icon={FLAG_META[t].icon} className="text-[11px]" />
              {FLAG_META[t].label}
              {employees && <span className="text-gray-400">{employees.filter((e) => e.flag_type === t).length}</span>}
            </Chip>
          ))}
        </div>
      )}

      <div ref={listTop} className="scroll-mt-24" />
      {error ? (
        <EmptyState icon={faCircleExclamation} title="Couldn't load the team">
          {error}{" "}
          <button type="button" onClick={retry} className="font-medium text-navy-light underline underline-offset-2">
            Try again
          </button>
        </EmptyState>
      ) : !filtered || !pageItems ? (
        <LoadingRows />
      ) : filtered.length === 0 ? (
        filtersOn ? (
          <EmptyState icon={faFilterCircleXmark} title="Nobody matches those filters">
            <button type="button" onClick={clearFilters} className="font-medium text-navy-light underline underline-offset-2">
              Clear filters
            </button>
          </EmptyState>
        ) : view === "flagged" ? (
          <EmptyState icon={faFlag} title="No one is flagged">
            Flag someone from the Employees list when they need a closer look, or to mark a new joiner or top performer.
          </EmptyState>
        ) : view === "archived" ? (
          <EmptyState icon={faBoxArchive} title="Nothing archived">
            When someone leaves, archive them from the Employees list. Their history stays here.
          </EmptyState>
        ) : (
          <EmptyState icon={faUsers} title="No one here yet">
            Add your first team member to get started.
          </EmptyState>
        )
      ) : view === "flagged" ? (
        <div className="space-y-6">
          {FLAG_TYPES.filter((t) => pageItems.some((e) => e.flag_type === t)).map((t) => (
            <section key={t}>
              <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold text-gray-700">
                <FlagBadge type={t} />
                <span className="text-gray-400">{filtered.filter((e) => e.flag_type === t).length}</span>
              </h2>
              <People list={pageItems.filter((e) => e.flag_type === t)} view={view} menuFor={actions.menuFor} />
            </section>
          ))}
        </div>
      ) : (
        <People list={pageItems} view={view} menuFor={actions.menuFor} />
      )}

      {ordered && ordered.length > 0 && (
        <Pagination page={paging.page} pageCount={paging.pageCount} total={ordered.length} pageSize={paging.pageSize} onChange={goToPage} />
      )}

      {actions.dialogs}
    </>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex h-9 shrink-0 items-center gap-2 rounded-full px-3.5 text-sm font-medium whitespace-nowrap transition ${
        active ? "bg-navy text-white shadow-sm" : "bg-white text-gray-700 ring-1 ring-gray-200 hover:bg-gray-50"
      }`}
    >
      {children}
    </button>
  );
}

type PeopleProps = { list: Employee[]; view: View; menuFor: ReturnType<typeof useTeamActions>["menuFor"] };

function People({ list, view, menuFor }: PeopleProps) {
  const archived = view === "archived";
  return (
    <>
      {/* desktop: table */}
      <div className="hidden rounded-2xl bg-white shadow-sm ring-1 ring-gray-200 lg:block">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-gray-100 text-xs font-medium tracking-wide text-gray-500 uppercase">
              <th className="py-3 pr-3 pl-5 font-medium">Person</th>
              <th className="px-3 py-3 font-medium">Department</th>
              {archived ? (
                <>
                  <th className="px-3 py-3 font-medium">Archived</th>
                  <th className="px-3 py-3 font-medium">Reviews kept</th>
                </>
              ) : (
                <>
                  <th className="px-3 py-3 font-medium">{view === "flagged" ? "Note" : "Flag"}</th>
                  <th className="px-3 py-3 font-medium">Latest score</th>
                  <th className="px-3 py-3 font-medium">This month</th>
                </>
              )}
              <th className="w-14 py-3 pr-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {list.map((e) => (
              <tr key={e.id} className="group transition-colors hover:bg-gray-50/80">
                <td className="py-3 pr-3 pl-5">
                  <PersonCell employee={e} linked={!archived} />
                </td>
                <td className="px-3 py-3 text-gray-700">{e.department}</td>
                {archived ? (
                  <>
                    <td className="px-3 py-3 text-gray-700">{formatDate(e.archived_at)}</td>
                    <td className="px-3 py-3 text-gray-700">{e.review_count}</td>
                  </>
                ) : (
                  <>
                    <td className="max-w-64 px-3 py-3">
                      {view === "flagged" ? (
                        <span className="line-clamp-2 text-gray-600">{e.flag_note || <span className="text-gray-400">No note</span>}</span>
                      ) : (
                        <span className="flex flex-wrap gap-1.5">
                          <FlagBadge type={e.flag_type} />
                          <LockedBadge locked={e.locked} />
                          {!e.flag_type && !e.locked && <span className="text-gray-300">—</span>}
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      <Score employee={e} />
                    </td>
                    <td className="px-3 py-3">
                      <ReviewLink employee={e} />
                    </td>
                  </>
                )}
                <td className="py-3 pr-3 text-right">
                  <Menu items={menuFor(e)} label={`Actions for ${e.name}`} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* phones + tablets: cards */}
      <ul className="grid gap-3 sm:grid-cols-2 lg:hidden">
        {list.map((e) => (
          <li key={e.id} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-gray-200">
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1">
                <PersonCell employee={e} linked={!archived} />
              </div>
              <div className="-mt-1 -mr-2">
                <Menu items={menuFor(e)} label={`Actions for ${e.name}`} />
              </div>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-gray-500">{e.department}</span>
              <FlagBadge type={e.flag_type} />
              <LockedBadge locked={e.locked} />
            </div>
            {view === "flagged" && e.flag_note && <p className="mt-2 line-clamp-2 text-sm text-gray-600">{e.flag_note}</p>}
            <div className="mt-3 flex items-center justify-between border-t border-gray-100 pt-3">
              {archived ? (
                <>
                  <span className="text-xs text-gray-500">Archived {formatDate(e.archived_at)}</span>
                  <span className="text-xs text-gray-500">{e.review_count} reviews kept</span>
                </>
              ) : (
                <>
                  <Score employee={e} />
                  <ReviewLink employee={e} />
                </>
              )}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

function ReviewLink({ employee: e }: { employee: Employee }) {
  if (e.role !== "employee") return <span className="text-gray-300">—</span>;
  return (
    <Link href={`/manager/reviews/${e.id}`} title={e.reviewed_this_month ? "Edit this month's review" : "Write this month's review"} className="rounded-full transition hover:opacity-80">
      <MonthStatus done={e.reviewed_this_month} />
    </Link>
  );
}

function PersonCell({ employee: e, linked }: { employee: Employee; linked: boolean }) {
  const name = (
    <span className="flex items-center gap-2">
      <span className="truncate font-medium text-gray-900">{e.name}</span>
      <RoleBadge role={e.role} />
    </span>
  );
  return (
    <div className="flex min-w-0 items-center gap-3">
      <Avatar id={e.id} name={e.name} />
      <div className="min-w-0">
        {linked ? (
          <Link href={`/manager/team/${e.id}`} className="block rounded hover:underline hover:decoration-gray-300 hover:underline-offset-4">
            {name}
          </Link>
        ) : (
          name
        )}
        <span className="block truncate text-xs text-gray-500">@{e.username}</span>
      </div>
    </div>
  );
}

function LoadingRows() {
  return (
    <div className="space-y-3 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-200" aria-label="Loading">
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="flex items-center gap-3">
          <Skeleton className="h-10 w-10 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3.5 w-40" />
            <Skeleton className="h-3 w-24" />
          </div>
          <Skeleton className="hidden h-6 w-20 rounded-full sm:block" />
        </div>
      ))}
    </div>
  );
}
