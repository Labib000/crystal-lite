import { clearSession, getSession, homeFor } from "./session";

export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

type Options = {
  method?: string;
  body?: unknown;
  auth?: boolean;
};

export async function api<T>(path: string, { method, body, auth = true }: Options = {}): Promise<T> {
  const session = auth ? getSession() : null;

  let res: Response;
  try {
    res = await fetch(path, {
      method: method ?? (body === undefined ? "GET" : "POST"),
      headers: {
        "Content-Type": "application/json",
        ...(session ? { Authorization: `Bearer ${session.access_token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError("Can't reach the server. Check your connection and try again.", 0);
  }

  const data = await res.json().catch(() => ({}));

  if (auth && res.status === 401) {
    clearSession();
    hardNavigate("/login?expired=1");
  } else if (auth && res.status === 403 && session) {
    hardNavigate(homeFor(session.role));
  }

  if (!res.ok) {
    throw new ApiError(data.error ?? "Something went wrong. Please try again.", res.status);
  }
  return data as T;
}

// a full reload on purpose, so nothing from the old session stays in memory
export function hardNavigate(path: string, replace = false) {
  if (replace) window.location.replace(path);
  else window.location.assign(path);
}
