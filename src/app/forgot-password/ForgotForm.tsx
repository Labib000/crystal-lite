"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { api, ApiError } from "@/lib/api";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";

export function ForgotForm() {
  const [login, setLogin] = useState("");
  const [sent, setSent] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await api<{ message: string }>("/api/auth/forgot-password", { body: { login }, auth: false });
      setSent(res.message);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <div className="space-y-6">
        <Alert tone="success">{sent}</Alert>
        <p className="text-sm text-gray-600">
          The link works for 30 minutes. Can&apos;t find it? Check your spam folder, or ask your manager to reset your
          password for you.
        </p>
        <Link href="/login" className="inline-block text-sm font-medium text-navy-light hover:text-navy">
          ← Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      {error && <Alert tone="error">{error}</Alert>}
      <Field
        label="Username or email"
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        value={login}
        onChange={(e) => setLogin(e.target.value)}
        required
        autoFocus
      />
      <Button type="submit" loading={busy} className="w-full">
        Send reset link
      </Button>
      <Link href="/login" className="block text-center text-sm font-medium text-navy-light hover:text-navy">
        ← Back to sign in
      </Link>
    </form>
  );
}
