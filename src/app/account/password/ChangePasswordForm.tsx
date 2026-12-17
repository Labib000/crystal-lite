"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import { passwordProblem } from "@/lib/password-rules";
import { homeFor, updateSession } from "@/lib/session";
import { useSession } from "@/components/RequireRole";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { PasswordField } from "@/components/ui/Field";
import { PasswordChecklist } from "@/components/PasswordChecklist";

export function ChangePasswordForm() {
  const { session, user } = useSession();
  const router = useRouter();
  const forced = user.must_change_password;

  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const problem = passwordProblem(next);
    if (problem) return setError(problem);
    if (next !== confirm) return setError("The two new passwords don't match.");

    setError("");
    setBusy(true);
    try {
      const res = await api<{ access_token: string; expires_in: number }>("/api/auth/change-password", {
        body: { current_password: current, new_password: next, remember_me: session.remember },
      });
      updateSession({
        access_token: res.access_token,
        expires_at: Date.now() + res.expires_in * 1000,
        must_change_password: false,
      });

      if (forced) {
        router.replace(homeFor(user.role));
        return;
      }
      setSaved(true);
      setCurrent("");
      setNext("");
      setConfirm("");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/5 sm:p-8">
      <h1 className="text-xl font-bold text-navy">{forced ? "Set a new password" : "Change password"}</h1>
      <p className="mt-1.5 text-sm text-gray-600">
        {forced
          ? "You're using a temporary password. Please choose your own before continuing."
          : "You'll stay signed in here. Any other devices will be signed out."}
      </p>

      <form onSubmit={onSubmit} className="mt-6 space-y-5">
        {error && <Alert tone="error">{error}</Alert>}
        {saved && <Alert tone="success">Password changed. Other devices have been signed out.</Alert>}

        <PasswordField
          label={forced ? "Temporary password" : "Current password"}
          autoComplete="current-password"
          value={current}
          onChange={(e) => setCurrent(e.target.value)}
          required
        />
        <div>
          <PasswordField
            label="New password"
            autoComplete="new-password"
            value={next}
            onChange={(e) => {
              setNext(e.target.value);
              setSaved(false);
            }}
            required
          />
          <PasswordChecklist value={next} />
        </div>
        <PasswordField
          label="Confirm new password"
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          required
        />

        <div className="flex items-center justify-end gap-3 pt-1">
          {!forced && (
            <Link href={homeFor(user.role)} className="text-sm font-medium text-gray-600 hover:text-gray-900">
              Cancel
            </Link>
          )}
          <Button type="submit" loading={busy}>
            Save password
          </Button>
        </div>
      </form>
    </div>
  );
}
