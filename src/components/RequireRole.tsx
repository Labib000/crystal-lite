"use client";

import { createContext, Suspense, use, useContext, useEffect, useState, type ReactNode } from "react";
import { browser } from "react-dom";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { getSession, homeFor, updateSession, type Session } from "@/lib/session";
import type { Me, Role } from "@/lib/types";
import { FullPageSpinner } from "./ui/Spinner";

type Ctx = { session: Session; user: Me };
const SessionContext = createContext<Ctx | null>(null);

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error("useSession needs to be inside <RequireRole>");
  return ctx;
}

type Props = {
  role?: Role;
  // the change-password page has to stay reachable while a change is forced
  allowPendingPassword?: boolean;
  children: ReactNode;
};

export function RequireRole(props: Props) {
  return (
    <Suspense fallback={<FullPageSpinner />}>
      <Gate {...props} />
    </Suspense>
  );
}

function Gate({ role, allowPendingPassword = false, children }: Props) {
  use(browser("the session lives in browser storage"));

  const router = useRouter();
  const [session] = useState(getSession);
  const [user, setUser] = useState<Me | null>(null);

  const mustChange = (user ?? session)?.must_change_password && !allowPendingPassword;
  const redirect = !session
    ? "/login"
    : role && session.role !== role
      ? homeFor(session.role)
      : mustChange
        ? "/account/password"
        : null;

  useEffect(() => {
    if (redirect) router.replace(redirect);
  }, [redirect, router]);

  useEffect(() => {
    if (!session) return;
    // double-check with the server - catches archived users and changed passwords
    api<{ user: Me }>("/api/auth/me")
      .then(({ user }) => {
        updateSession({ must_change_password: user.must_change_password });
        setUser(user);
      })
      .catch(() => {});
  }, [session]);

  if (redirect || !session || !user) return <FullPageSpinner />;

  return <SessionContext value={{ session, user }}>{children}</SessionContext>;
}
