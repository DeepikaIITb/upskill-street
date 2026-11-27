import { getDay } from "@/lib/course";
import { aggregate } from "@/lib/stats";
import { allResponses, db } from "@/lib/supabaseServer";

export async function GET(req: Request) {
  const day = getDay(Number(new URL(req.url).searchParams.get("day")));
  if (!day) return Response.json({ error: "bad request" }, { status: 400 });
  const sb = db();
  if (!sb) return Response.json({ configured: false, total: 0, counts: [] });

  const rows = await allResponses(sb, day.day);
  if (!rows) return Response.json({ error: "db" }, { status: 500 });
  return Response.json(aggregate(day, rows), { headers: { "cache-control": "no-store" } });
}
