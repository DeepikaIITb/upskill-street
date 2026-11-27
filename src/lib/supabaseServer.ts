import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null | undefined;

/**
 * Server-side Supabase client using the secret (service role) key.
 * The key never reaches the phone. Returns null until the env vars are set,
 * so the app still runs locally without a backend.
 */
export function db(): SupabaseClient | null {
  if (client !== undefined) return client;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  client = url && key ? createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }) : null;
  return client;
}

export const notConfigured = () => Response.json({ configured: false }, { status: 503 });

type Row = { answer: unknown; followup: unknown; correct: boolean | null; day: number; created_at: string };

/**
 * All responses (optionally for one day), newest first. Supabase returns at most
 * 1,000 rows per request, so this pages through until it has everything.
 */
export async function allResponses(sb: SupabaseClient, day?: number): Promise<Row[] | null> {
  const PAGE = 1000;
  const out: Row[] = [];
  for (let from = 0; from < 100_000; from += PAGE) {
    let q = sb.from("responses").select("day, answer, followup, correct, created_at");
    if (day !== undefined) q = q.eq("day", day);
    const { data, error } = await q.order("id", { ascending: false }).range(from, from + PAGE - 1);
    if (error) return null;
    out.push(...(data as Row[]));
    if (!data || data.length < PAGE) break;
  }
  return out;
}
