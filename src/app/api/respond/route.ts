import { COURSE, getDay, TOTAL_DAYS } from "@/lib/course";
import { unlockedDay } from "@/lib/schedule";
import { grade, validAnswer } from "@/lib/stats";
import { db, notConfigured } from "@/lib/supabaseServer";

const ID = /^[a-zA-Z0-9-]{16,64}$/;

export async function POST(req: Request) {
  const sb = db();
  if (!sb) return notConfigured();
  const body = await req.json().catch(() => null);
  const day = getDay(Number(body?.day));
  if (!ID.test(body?.device_id ?? "") || !day) return Response.json({ error: "bad request" }, { status: 400 });
  if (day.day > unlockedDay(COURSE.launch_date, TOTAL_DAYS)) return Response.json({ error: "not open yet" }, { status: 400 });
  if (!validAnswer(day, body.answer)) return Response.json({ error: "bad answer" }, { status: 400 });

  let followup = body.followup ?? null;
  if (day.followup?.type === "poll" && !(Number.isInteger(followup) && followup >= 0 && followup < day.followup.options.length)) followup = null;
  if (day.followup?.type === "reflect" && typeof followup === "string") followup = followup.slice(0, 500);
  if (!day.followup) followup = null;

  // graded on the server, never trusted from the phone
  const correct = grade(day, body.answer);

  // first answer per person per day wins; repeats are ignored
  const { error } = await sb
    .from("responses")
    .upsert(
      { device_id: body.device_id, day: day.day, task_type: day.task.type, answer: body.answer, followup, correct },
      { onConflict: "device_id,day", ignoreDuplicates: true },
    );
  if (error) return Response.json({ error: "db" }, { status: 500 });
  return Response.json({ ok: true });
}
