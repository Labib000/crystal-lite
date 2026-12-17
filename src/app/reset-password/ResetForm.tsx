"use client";

import Link from "next/link";
import { use, useState, type FormEvent } from "react";
import { browser } from "react-dom";
import { api, ApiError } from "@/lib/api";
import { passwordProblem } from "@/lib/password-rules";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { PasswordField } from "@/components/ui/Field";
import { PasswordChecklist } from "@/components/PasswordChecklist";

export function ResetForm() {
  use(browser("the reset token is read from the URL"));

  const [token] = useState(() => new URLSearchParams(window.location.search).get("token") ?? "");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!token) {
    return (
      <div className="space-y-5">
        <Alert tone="error">This reset link isn&apos;t complete. Try opening it from the email again.</Alert>
        <Link href="/forgot-password" className="text-sm font-medium text-navy-light hover:text-navy">
          Send me a new link
        </Link>
      </div>
    );
  }

  if (done) {
    return (
      <div className="space-y-6">
        <Alert tone="success">Your password has been updated.</Alert>
        <Link
          href="/login"
          className="inline-flex w-full justify-center rounded-lg bg-navy px-4 py-2.5 text-sm font-semibold text-white hover:bg-navy-light"
        >
          Sign in
        </Link>
      </div>
    );
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const problem = passwordProblem(password);
    if (problem) return setError(problem);
    if (password !== confirm) return setError("The two passwords don't match.");

    setError("");
    setBusy(true);
    try {
      await api("/api/auth/reset-password", { body: { token, new_password: password }, auth: false });
      // don't leave the token sitting in the address bar
      window.history.replaceState(null, "", "/reset-password");
      setDone(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      {error && <Alert tone="error">{error}</Alert>}
      <div>
        <PasswordField
          label="New password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          autoFocus
        />
        <PasswordChecklist value={password} />
      </div>
      <PasswordField
        label="Confirm new password"
        autoComplete="new-password"
        value={confirm}
        onChange={(e) => setConfirm(e.target.value)}
        required
      />
      <Button type="submit" loading={busy} className="w-full">
        Update password
      </Button>
    </form>
  );
}
