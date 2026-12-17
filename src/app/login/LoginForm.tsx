"use client";

import Link from "next/link";
import { use, useEffect, useState, type FormEvent } from "react";
import { browser } from "react-dom";
import { useRouter } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import { getSession, homeFor, saveSession } from "@/lib/session";
import type { LoginResponse } from "@/lib/types";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Field, PasswordField } from "@/components/ui/Field";

// sample logins so reviewers can try both sides of the app
const DEMO = [
  { role: "Manager", username: "asha", password: "Crystal@2026" },
  { role: "Employee", username: "rahul", password: "Welcome@2026" },
];

export function LoginForm() {
  use(browser("checks for an existing session"));

  const router = useRouter();
  const [existing] = useState(getSession);
  const [expired] = useState(() => new URLSearchParams(window.location.search).has("expired"));

  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (existing) router.replace(homeFor(existing.role));
  }, [existing, router]);

  // next can keep this page alive in the background, so don't come back with a stuck spinner
  useEffect(() => () => setBusy(false), []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await api<LoginResponse>("/api/auth/login", {
        body: { login, password, remember_me: remember },
        auth: false,
      });
      saveSession(res, remember);
      router.replace(res.must_change_password ? "/account/password" : homeFor(res.role));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
      setPassword("");
      setBusy(false);
    }
  }

  if (existing) return null;

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      {expired && !error && <Alert tone="warning">Your session expired. Please sign in again.</Alert>}
      {error && <Alert tone="error">{error}</Alert>}

      <Field
        label="Username or email"
        name="username"
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        value={login}
        onChange={(e) => setLogin(e.target.value)}
        required
        autoFocus
      />

      <div>
        <PasswordField
          label="Password"
          name="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <div className="mt-2 text-right">
          <Link href="/forgot-password" className="text-sm font-medium text-navy-light hover:text-navy">
            Forgot password?
          </Link>
        </div>
      </div>

      <label className="flex cursor-pointer items-start gap-2.5 text-sm text-gray-700">
        <input
          type="checkbox"
          checked={remember}
          onChange={(e) => setRemember(e.target.checked)}
          className="mt-0.5 h-4 w-4 rounded border-gray-300 accent-navy"
        />
        <span>
          Keep me signed in for 7 days
          <span className="block text-xs text-gray-500">Leave this off on shared computers.</span>
        </span>
      </label>

      <Button type="submit" loading={busy} className="w-full">
        Sign in
      </Button>

      <div className="rounded-xl bg-sky-50 p-4 ring-1 ring-sky-100">
        <p className="text-xs font-semibold tracking-wide text-navy-light uppercase">Demo accounts for the assessment</p>
        <ul className="mt-2.5 space-y-2">
          {DEMO.map((d) => (
            <li key={d.username} className="flex items-center justify-between gap-3 text-sm">
              <span className="min-w-0">
                <span className="block font-medium text-gray-900">{d.role}</span>
                <span className="block truncate text-xs text-gray-600">
                  <code className="font-mono">{d.username}</code> · <code className="font-mono">{d.password}</code>
                </span>
              </span>
              <button
                type="button"
                onClick={() => {
                  setLogin(d.username);
                  setPassword(d.password);
                  setError("");
                }}
                aria-label={`Fill in the ${d.role.toLowerCase()} demo account`}
                className="shrink-0 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-navy ring-1 ring-gray-300 transition hover:bg-gray-50"
              >
                Use
              </button>
            </li>
          ))}
        </ul>
      </div>
    </form>
  );
}
