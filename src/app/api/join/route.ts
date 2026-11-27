import { db, notConfigured } from "@/lib/supabaseServer";

const ID = /^[a-zA-Z0-9-]{16,64}$/;

export async function POST(req: Request) {
  const sb = db();
  if (!sb) return notConfigured();
  const body = await req.json().catch(() => null);
  const deviceId = body?.device_id;
  const firstName = typeof body?.first_name === "string" ? body.first_name.trim().slice(0, 30) : "";
  const flat = typeof body?.flat === "string" ? body.flat.trim().slice(0, 12) : null;
  if (!ID.test(deviceId ?? "") || !firstName) return Response.json({ error: "bad request" }, { status: 400 });

  const { error } = await sb.from("users").upsert({ device_id: deviceId, first_name: firstName, flat: flat || null }, { onConflict: "device_id" });
  if (error) return Response.json({ error: "db" }, { status: 500 });
  return Response.json({ ok: true });
}
