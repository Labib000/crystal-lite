"use client";

import { useState, type FormEvent } from "react";
import { faBuilding, faPlus } from "@fortawesome/free-solid-svg-icons";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Dropdown } from "@/components/ui/Dropdown";
import { Field } from "@/components/ui/Field";
import { SlideOver } from "@/components/ui/SlideOver";
import { api, ApiError } from "@/lib/api";
import { employeeProblems, type Employee, type EmployeeInput } from "@/lib/team";

const NEW_DEPARTMENT = "__new";

type Props = {
  open: boolean;
  onClose: () => void;
  session: number; // bumps on every open, so the fields start fresh
  employee: Employee | null; // null = adding someone
  departments: string[];
  takenUsernames: string[];
  isSelf: boolean;
  onSaved: (result: { employee: Employee; temp_password?: string }) => void;
};

function suggestUsername(name: string, taken: string[]) {
  const parts = name.toLowerCase().normalize("NFKD").replace(/[^a-z\s]/g, "").split(/\s+/).filter(Boolean);
  if (!parts.length) return "";
  const first = parts[0];
  if (first.length >= 3 && !taken.includes(first)) return first;
  return parts.length > 1 ? `${first}.${parts[parts.length - 1]}` : first;
}

function startingValues(employee: Employee | null): EmployeeInput {
  return {
    name: employee?.name ?? "",
    username: employee?.username ?? "",
    email: employee?.email ?? "",
    department: employee?.department ?? "",
    role: employee?.role ?? "employee",
  };
}

export function EmployeeForm({ open, onClose, session, employee, departments, takenUsernames, isSelf, onSaved }: Props) {
  const adding = !employee;
  const [values, setValues] = useState(() => startingValues(employee));
  const [usernameTouched, setUsernameTouched] = useState(!adding);
  const [newDepartment, setNewDepartment] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // a new open: start from scratch (kept mounted so the panel can animate out)
  const [seenSession, setSeenSession] = useState(session);
  if (seenSession !== session) {
    setSeenSession(session);
    setValues(startingValues(employee));
    setUsernameTouched(!adding);
    setNewDepartment(false);
    setShowErrors(false);
    setServerError(null);
  }

  const problems = employeeProblems(values);
  const errorFor = (field: keyof EmployeeInput) => (showErrors ? problems[field] : undefined);

  function set<K extends keyof EmployeeInput>(field: K, value: EmployeeInput[K]) {
    setValues((v) => {
      const next = { ...v, [field]: value };
      if (field === "name" && !usernameTouched) next.username = suggestUsername(String(value), takenUsernames);
      return next;
    });
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setShowErrors(true);
    setServerError(null);
    if (Object.keys(problems).length) return;

    setSaving(true);
    try {
      const result = adding
        ? await api<{ employee: Employee; temp_password: string }>("/api/employees", { body: values })
        : await api<{ employee: Employee }>(`/api/employees/${employee.id}`, { method: "PATCH", body: values });
      onSaved(result);
    } catch (err) {
      setServerError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <SlideOver
      open={open}
      onClose={onClose}
      title={adding ? "Add employee" : `Edit ${employee.name}`}
      description={adding ? "They'll get a temporary password to sign in with." : "Changes apply straight away."}
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="employee-form" loading={saving}>
            {adding ? "Add employee" : "Save changes"}
          </Button>
        </>
      }
    >
      <form id="employee-form" onSubmit={submit} noValidate className="space-y-5">
        {serverError && <Alert tone="error">{serverError}</Alert>}

        <Field
          label="Full name"
          value={values.name}
          onChange={(e) => set("name", e.target.value)}
          placeholder="e.g. Kavya Iyer"
          autoComplete="off"
          error={errorFor("name")}
        />
        <Field
          label="Username"
          value={values.username}
          onChange={(e) => {
            setUsernameTouched(true);
            set("username", e.target.value.toLowerCase());
          }}
          placeholder="e.g. kavya"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          hint="What they type to sign in."
          error={errorFor("username")}
        />
        <Field
          label="Work email (optional)"
          type="email"
          value={values.email}
          onChange={(e) => set("email", e.target.value)}
          placeholder="name@company.com"
          autoComplete="off"
          hint="Needed for password reset emails. They can also sign in with it."
          error={errorFor("email")}
        />

        <div className="space-y-3">
          <Dropdown
            label="Department"
            placeholder="Choose a department…"
            icon={faBuilding}
            value={newDepartment ? NEW_DEPARTMENT : values.department}
            onChange={(v) => {
              if (v === NEW_DEPARTMENT) {
                setNewDepartment(true);
                set("department", "");
              } else {
                setNewDepartment(false);
                set("department", v);
              }
            }}
            error={newDepartment ? undefined : errorFor("department")}
            options={[
              ...departments.map((d) => ({ value: d, label: d })),
              { value: NEW_DEPARTMENT, label: "Add new department…", icon: faPlus, divider: true },
            ]}
          />
          {newDepartment && (
            <div className="animate-fade-in">
              <Field
                label="New department name"
                value={values.department}
                onChange={(e) => set("department", e.target.value)}
                placeholder="e.g. Cold Storage"
                autoFocus
                error={errorFor("department")}
              />
            </div>
          )}
        </div>

        <fieldset>
          <legend className="mb-1.5 text-sm font-medium text-gray-700">Role</legend>
          <div className="grid grid-cols-2 gap-2">
            {(["employee", "manager"] as const).map((role) => {
              const locked = isSelf && role === "employee";
              const selected = values.role === role;
              return (
                <label
                  key={role}
                  className={`flex cursor-pointer flex-col rounded-lg border px-3 py-2.5 text-sm transition ${
                    selected ? "border-navy-light bg-navy/5 ring-1 ring-navy-light" : "border-gray-300 hover:border-gray-400"
                  } ${locked ? "cursor-not-allowed opacity-50" : ""}`}
                >
                  <input
                    type="radio"
                    name="role"
                    value={role}
                    checked={selected}
                    disabled={locked}
                    onChange={() => set("role", role)}
                    className="sr-only"
                  />
                  <span className="font-medium text-gray-900 capitalize">{role}</span>
                  <span className="text-xs text-gray-500">{role === "manager" ? "Reviews the team" : "Sees their own reviews"}</span>
                </label>
              );
            })}
          </div>
          {isSelf && <p className="mt-1.5 text-xs text-gray-500">You can&apos;t remove your own manager access.</p>}
          {!adding && !isSelf && values.role !== employee.role && (
            <p className="mt-1.5 text-xs text-amber-700">They&apos;ll be signed out and need to sign in again.</p>
          )}
        </fieldset>
      </form>
    </SlideOver>
  );
}
