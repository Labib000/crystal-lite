import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

export function db() {
  if (client) return client;

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) {
    throw new Error("SUPABASE_URL / SUPABASE_SECRET_KEY missing - check .env.local");
  }

  // the dashboard sometimes hands out .../rest/v1/ - supabase-js wants just the origin
  client = createClient(new URL(url).origin, key, { auth: { persistSession: false } });
  return client;
}
