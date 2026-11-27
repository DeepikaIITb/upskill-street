import { FEEDBACK_DAYS } from "@/lib/feedback";
import { db, notConfigured } from "@/lib/supabaseServer";

const ID = /^[a-zA-Z0-9-]{16,64}$/;

/** Star rating + optional comment after Day 1, 3, 7 and 14. First one per person per checkpoint wins. */
export async function POST(req: Request) {
  const sb = db();
  if (!sb) return notConfigured();
  const body = await req.json().catch(() => null);
  const day = Number(body?.after_day);
  const stars = Number(body?.stars);
  if (!ID.test(body?.device_id ?? "") || !FEEDBACK_DAYS.includes(day) || !Number.isInteger(stars) || stars < 1 || stars > 5)
    return Response.json({ error: "bad request" }, { status: 400 });
  const comment = typeof body.comment === "string" ? body.comment.trim().slice(0, 1000) || null : null;
  const lang = body.lang === "hi" ? "hi" : "en";

  const { error } = await sb
    .from("feedback")
    .upsert({ device_id: body.device_id, after_day: day, stars, comment, lang }, { onConflict: "device_id,after_day", ignoreDuplicates: true });
  if (error) return Response.json({ error: "db" }, { status: 500 });
  return Response.json({ ok: true });
}
