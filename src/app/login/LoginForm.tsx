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
    </form>
  );
}
