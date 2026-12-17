"use client";

import { hardNavigate } from "@/lib/api";
import { clearSession } from "@/lib/session";

export function useLogout() {
  return () => {
    clearSession();
    // full reload so the last user's pages don't linger in memory
    hardNavigate("/login", true);
  };
}
