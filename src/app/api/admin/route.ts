import { createHash, timingSafeEqual } from "node:crypto";
import { COURSE, TOTAL_DAYS } from "@/lib/course";
import { unlockedDay } from "@/lib/schedule";
import { aggregate } from "@/lib/stats";
import { allResponses, db } from "@/lib/supabaseServer";

export const dynamic = "force-dynamic";

const hash = (s: string) => createHash("sha256").update(s).digest();

function passcodeOk(given: unknown) {
  const real = process.env.ADMIN_PASSCODE;
  if (!real || typeof given !== "string") return false;
  return timingSafeEqual(hash(given), hash(real)); // same length, constant time
}

/** Everything the admin page needs, built only from real rows. */
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  if (!process.env.ADMIN_PASSCODE) return Response.json({ error: "ADMIN_PASSCODE is not set" }, { status: 503 });
  if (!passcodeOk(body?.passcode)) {
    await new Promise((r) => setTimeout(r, 800)); // slow down guessing
    return Response.json({ error: "wrong passcode" }, { status: 401 });
  }
  const unlocked = unlockedDay(COURSE.launch_date, TOTAL_DAYS);
  const sb = db();
  // no database yet (e.g. on your own computer): still let the committee in, with empty numbers,
  // so day previews work before Supabase is set up
  if (!sb) {
    const days = COURSE.days.map((d) => ({ day: d.day, stats: { ...aggregate(d, []), configured: false }, lines: [] }));
    return Response.json({ configured: false, users: 0, unlocked, days }, { headers: { "cache-control": "no-store" } });
  }

  const [{ count: users, error: uErr }, rows] = await Promise.all([sb.from("users").select("*", { count: "exact", head: true }), allResponses(sb)]);
  if (uErr || !rows) return Response.json({ error: "db" }, { status: 500 });

  const days = COURSE.days.map((d) => {
    const mine = rows.filter((r) => r.day === d.day);
    const stats = aggregate(d, mine);
    // reflect answers are anonymous one-liners; show the latest few
    const lines = d.task.type === "reflect" ? mine.map((r) => r.answer).filter((a): a is string => typeof a === "string").slice(0, 30) : undefined;
    return { day: d.day, stats, lines };
  });

  return Response.json(
    { configured: true, users: users ?? 0, unlocked, days },
    { headers: { "cache-control": "no-store" } },
  );
}
