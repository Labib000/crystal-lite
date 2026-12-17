import type { LoginResponse, Role } from "./types";

// "Remember me" -> localStorage (survives closing the browser),
// otherwise sessionStorage (gone when the tab closes).

const KEY = "cpl_session";

export type Session = {
  access_token: string;
  role: Role;
  user: { id: string; name: string };
  expires_at: number;
  must_change_password: boolean;
  remember: boolean;
};

export function saveSession(data: LoginResponse, remember: boolean) {
  clearSession();
  const session: Session = {
    access_token: data.access_token,
    role: data.role,
    user: data.user,
    expires_at: Date.now() + data.expires_in * 1000,
    must_change_password: data.must_change_password,
    remember,
  };
  storeFor(remember).setItem(KEY, JSON.stringify(session));
  return session;
}

export function getSession(): Session | null {
  for (const store of [sessionStorage, localStorage]) {
    const raw = store.getItem(KEY);
    if (!raw) continue;
    try {
      const session = JSON.parse(raw) as Session;
      if (session.access_token && session.expires_at > Date.now()) return session;
    } catch {
      // fall through and clear it
    }
    store.removeItem(KEY);
  }
  return null;
}

export function updateSession(patch: Partial<Session>) {
  const current = getSession();
  if (!current) return;
  storeFor(current.remember).setItem(KEY, JSON.stringify({ ...current, ...patch }));
}

export function clearSession() {
  sessionStorage.removeItem(KEY);
  localStorage.removeItem(KEY);
}

export function homeFor(role: Role) {
  return role === "manager" ? "/manager" : "/me";
}

function storeFor(remember: boolean) {
  return remember ? localStorage : sessionStorage;
}
