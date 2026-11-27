import { createHash, timingSafeEqual } from "node:crypto";
import { COURSE, TOTAL_DAYS } from "@/lib/course";
import { unlockedDay } from "@/lib/schedule";
import { aggregate } from "@/lib/stats";
import { FEEDBACK_DAYS } from "@/lib/feedback";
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
    return Response.json({ configured: false, users: 0, unlocked, days, feedback: [] }, { headers: { "cache-control": "no-store" } });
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

  // feedback after days 1, 3, 7, 14: average stars, how they spread, and the latest comments.
  // If the feedback table hasn't been created yet, this stays empty rather than failing the page.
  const { data: fb } = await sb.from("feedback").select("after_day, stars, comment, lang, created_at").order("id", { ascending: false }).limit(5000);
  const feedback = FEEDBACK_DAYS.map((d) => {
    const mine = (fb ?? []).filter((r) => r.after_day === d);
    const dist = [1, 2, 3, 4, 5].map((n) => mine.filter((r) => r.stars === n).length);
    const avg = mine.length ? mine.reduce((a, r) => a + r.stars, 0) / mine.length : 0;
    const comments = mine.filter((r) => r.comment).slice(0, 40).map((r) => ({ stars: r.stars, comment: r.comment as string, lang: r.lang as string }));
    return { day: d, count: mine.length, avg: Math.round(avg * 10) / 10, dist, comments };
  });

  return Response.json(
    { configured: true, users: users ?? 0, unlocked, days, feedback },
    { headers: { "cache-control": "no-store" } },
  );
}
