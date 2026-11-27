"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { FizzSays } from "@/components/Fizz";
import { Accent, Button, Headline, Label, TopBar } from "@/components/ui";
import { COURSE, getDay, TOTAL_DAYS, type Day } from "@/lib/course";
import { istLabel, unlockTime } from "@/lib/schedule";
import type { DayStats } from "@/lib/stats";

type AdminDay = { day: number; stats: DayStats; lines?: string[] };
type FeedbackDay = { day: number; count: number; avg: number; dist: number[]; comments: { stars: number; comment: string; lang: string }[] };
type AdminData = { configured?: boolean; users: number; unlocked: number; days: AdminDay[]; feedback?: FeedbackDay[] };

/** Star ratings and comments people left after Day 1, 3, 7 and 14. */
function FeedbackPanel({ items }: { items: FeedbackDay[] }) {
  const [open, setOpen] = useState(items[0]?.day ?? 1);
  const cur = items.find((f) => f.day === open);
  return (
    <section>
      <Label>Feedback after Day 1, 3, 7 and 14</Label>
      <div className="mt-3 grid grid-cols-4 gap-2">
        {items.map((f) => (
          <button
            key={f.day}
            type="button"
            onClick={() => setOpen(f.day)}
            aria-pressed={open === f.day}
            className={`rounded-2xl border-2 px-2 py-2.5 text-center ${open === f.day ? "border-slate bg-paper" : "border-line"}`}
          >
            <span className="label block text-[0.58rem] text-muted">Day {f.day}</span>
            <span className="headline block text-[1.5rem] text-coral-ink">{f.count ? f.avg.toFixed(1) : "–"}</span>
            <span className="block text-[0.72rem] text-muted">
              {f.count} {f.count === 1 ? "rating" : "ratings"}
            </span>
          </button>
        ))}
      </div>
      {cur && cur.count > 0 && (
        <div className="mt-4">
          <ol className="flex flex-col gap-1">
            {[5, 4, 3, 2, 1].map((n) => (
              <li key={n} className="grid grid-cols-[3rem_1fr_2.5rem] items-center gap-2 text-sm">
                <span className="text-coral">{"★".repeat(n)}</span>
                <span className="h-3 overflow-hidden rounded-full bg-slate/15">
                  <span className="block h-full rounded-full bg-coral" style={{ width: `${pct(cur.dist[n - 1], cur.count)}%` }} />
                </span>
                <span className="text-right font-mono text-slate">{cur.dist[n - 1]}</span>
              </li>
            ))}
          </ol>
          {cur.comments.length > 0 && (
            <ul className="mt-4 flex flex-col gap-2">
              {cur.comments.map((c, i) => (
                <li key={i} lang={c.lang} className="rounded-2xl border-2 border-line px-3.5 py-2.5 text-[0.95rem] leading-snug text-slate">
                  <span className="mr-1.5 text-coral">{"★".repeat(c.stars)}</span>
                  {c.comment}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {cur && cur.count === 0 && <p className="mt-3 text-sm text-muted">No feedback for Day {cur.day} yet.</p>}
    </section>
  );
}

const KEY = "us:admin";
const pct = (n: number, d: number) => (d ? Math.round((n / d) * 100) : 0);
const q = (t: string) => `“${t}”`;

export default function Admin() {
  const [code, setCode] = useState("");
  const [data, setData] = useState<AdminData | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function load(passcode: string) {
    setBusy(true);
    setErr("");
    try {
      const res = await fetch("/api/admin", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ passcode }), cache: "no-store" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        sessionStorage.removeItem(KEY);
        setErr(res.status === 401 ? "That passcode didn't work." : res.status === 503 ? "The backend isn't set up yet. See the README." : "Couldn't load. Try again.");
        return;
      }
      sessionStorage.setItem(KEY, passcode);
      setData(json as AdminData);
    } catch {
      setErr("You look offline.");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    const saved = sessionStorage.getItem(KEY);
    if (saved) load(saved);
  }, []);

  return (
    <div className="relative mx-auto min-h-dvh w-full max-w-2xl">
      <div aria-hidden className="pointer-events-none fixed inset-2 border border-line" />
      <main className="relative flex flex-col px-6 pt-4 pb-10">
        <TopBar right={<span className="label rounded-full border-2 border-slate px-3 py-1 text-[0.6rem] text-slate">Admin</span>} />
        {!data ? (
          <form
            className="mx-auto mt-6 flex w-full max-w-sm flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (code) load(code);
            }}
          >
            <Headline size="lg">
              Committee <Accent>only.</Accent>
            </Headline>
            <label className="label text-[0.65rem] text-muted">
              Passcode
              <input
                type="password"
                autoComplete="current-password"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="mt-1.5 h-13 w-full rounded-xl border-2 border-slate bg-paper px-4 font-sans text-lg font-normal tracking-normal normal-case text-slate focus:ring-4 focus:ring-coral/40 focus:outline-none"
              />
            </label>
            {err && (
              <p role="alert" className="text-[0.95rem] font-semibold text-coral-deep">
                {err}
              </p>
            )}
            <Button type="submit" disabled={!code || busy}>
              {busy ? "Checking…" : "Open dashboard"}
            </Button>
            <FizzSays className="mt-6" width={90}>
              Secret handshake first. Then all the numbers.
            </FizzSays>
          </form>
        ) : (
          <Dashboard data={data} onRefresh={() => load(sessionStorage.getItem(KEY) ?? "")} busy={busy} />
        )}
      </main>
    </div>
  );
}

function Dashboard({ data, onRefresh, busy }: { data: AdminData; onRefresh: () => void; busy: boolean }) {
  const byDay = new Map(data.days.map((d) => [d.day, d]));
  const done = (n: number) => byDay.get(n)?.stats.total ?? 0;
  const day1 = done(1);
  const max = Math.max(1, ...data.days.map((d) => d.stats.total));
  const [week, setWeek] = useState(Math.min(2, Math.max(1, Math.ceil(data.unlocked / 7))));
  const summary = weeklySummary(week, data);
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      document.getElementById("summary")?.focus();
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex items-end justify-between gap-4">
        <Headline size="lg">
          How the street is <Accent>doing.</Accent>
        </Headline>
        <button onClick={onRefresh} disabled={busy} className="label min-h-11 shrink-0 px-1 text-muted underline decoration-coral underline-offset-4">
          {busy ? "Loading…" : "↻ Refresh"}
        </button>
      </div>

      {data.configured === false && (
        <p className="rounded-2xl border-2 border-dashed border-coral-ink px-4 py-3 text-[0.95rem] text-slate">
          No database connected yet, so the numbers below are all zero. Day previews still work.
        </p>
      )}

      {/* open any day, even locked ones; nothing is saved */}
      <section>
        <Label>Preview any day</Label>
        <ol className="mt-3 grid grid-cols-7 gap-2">
          {COURSE.days.map((d) => (
            <li key={d.day}>
              <Link
                href={`/day/${d.day}?preview=1`}
                aria-label={`Preview Day ${d.day}: ${d.title}`}
                className={`grid aspect-square place-items-center rounded-full border-2 font-mono text-sm font-bold transition-transform active:scale-90 ${d.day <= data.unlocked ? "border-slate bg-coral text-white" : "border-dashed border-muted text-slate"}`}
              >
                {d.day}
              </Link>
            </li>
          ))}
        </ol>
        <p className="mt-2 text-sm text-muted">Filled = open for residents. Previews aren&apos;t saved or counted.</p>
      </section>

      {/* headline numbers */}
      <div className="grid grid-cols-3 gap-3">
        <Stat n={data.users} label="Joined" />
        <Stat n={day1} label="Did Day 1" />
        <Stat n={data.unlocked} label={`Day open / ${TOTAL_DAYS}`} />
      </div>

      {data.feedback && data.feedback.length > 0 && <FeedbackPanel items={data.feedback} />}

      {/* drop-off */}
      <section>
        <Label>Completions, Day 1 to Day {TOTAL_DAYS}</Label>
        <ol className="mt-3 flex flex-col gap-1.5">
          {Array.from({ length: TOTAL_DAYS }, (_, i) => i + 1).map((n) => {
            const t = done(n);
            const open = n <= data.unlocked;
            return (
              <li key={n} className="grid grid-cols-[2.5rem_1fr_5.5rem] items-center gap-2 text-sm">
                <span className="font-mono font-bold text-slate">D{String(n).padStart(2, "0")}</span>
                <span className="h-5 overflow-hidden rounded-full border-2 border-slate bg-paper">
                  <span className="block h-full bg-coral" style={{ width: `${(t / max) * 100}%` }} />
                </span>
                <span className="text-right font-mono text-slate">{open ? `${t}${day1 && n > 1 ? ` · ${pct(t, day1)}%` : ""}` : "locked"}</span>
              </li>
            );
          })}
        </ol>
        <p className="mt-2 text-sm text-muted">% is compared with Day 1.</p>
      </section>

      {/* weekly summary */}
      <section className="rounded-3xl border-2 border-slate bg-paper p-5 shadow-sticker">
        <div className="flex items-center justify-between gap-3">
          <Label>WhatsApp summary</Label>
          <div className="flex gap-1" role="group" aria-label="Which week">
            {[1, 2].map((w) => (
              <button
                key={w}
                aria-pressed={week === w}
                onClick={() => setWeek(w)}
                className={`label min-h-11 rounded-full border-2 border-slate px-3 text-[0.65rem] ${week === w ? "bg-slate text-beige" : "text-slate"}`}
              >
                Week {w}
              </button>
            ))}
          </div>
        </div>
        <textarea
          id="summary"
          readOnly
          value={summary}
          rows={9}
          className="mt-3 w-full resize-none rounded-xl border-2 border-dashed border-slate/50 bg-beige p-3 font-mono text-[0.82rem] leading-relaxed text-slate"
        />
        <div className="mt-3 grid grid-cols-2 gap-3">
          <Button onClick={copy}>{copied ? "Copied ✓" : "Copy weekly summary"}</Button>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(summary)}`}
            target="_blank"
            rel="noreferrer"
            className="squish inline-flex min-h-14 items-center justify-center rounded-full border-2 border-slate/70 px-4 text-lg font-bold text-slate"
          >
            Open WhatsApp
          </a>
        </div>
      </section>

      {/* per-day answers */}
      <section>
        <Label>Answers by day</Label>
        <div className="mt-3 flex flex-col gap-3">
          {COURSE.days.map((d) => (
            <DayBlock key={d.day} day={d} data={byDay.get(d.day)} open={d.day <= data.unlocked} />
          ))}
        </div>
      </section>
    </div>
  );
}

function Stat({ n, label }: { n: number; label: string }) {
  return (
    <div className="rounded-2xl border-2 border-slate bg-paper p-3 text-center">
      <div className="headline text-[2.2rem] leading-none text-coral-ink">{n}</div>
      <div className="label mt-1 text-[0.58rem] text-muted">{label}</div>
    </div>
  );
}

type BarRow = { label: string; n: number; right?: boolean };

function Bars({ rows, total }: { rows: BarRow[]; total: number }) {
  return (
    <ul className="flex flex-col gap-2">
      {rows.map((r, i) => (
        <li key={i}>
          <div className="flex items-baseline justify-between gap-3 text-[0.9rem] text-slate">
            <span className={r.right ? "font-semibold" : ""}>
              {r.right && <span className="text-good">✓ </span>}
              {r.label}
            </span>
            <span className="shrink-0 font-mono text-sm">
              {r.n} · {pct(r.n, total)}%
            </span>
          </div>
          <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-slate/10">
            <div className={`h-full ${r.right ? "bg-slate" : "bg-coral"}`} style={{ width: `${pct(r.n, total)}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

function DayBlock({ day, data, open }: { day: Day; data?: AdminDay; open: boolean }) {
  const s = data?.stats;
  const total = s?.total ?? 0;
  const t = day.task;
  let body: React.ReactNode = <p className="text-sm text-muted">No answers yet.</p>;

  if (s && total > 0) {
    const c = s.counts;
    switch (t.type) {
      case "sort": {
        const right = day.answer as ("good" | "bad")[];
        const labels = t.labels ?? { good: "Good fit", bad: "Bad fit" };
        body = (
          <Bars
            total={total}
            rows={t.items.map((it, i) => {
              const [g, b] = (c as number[][])[i] ?? [0, 0];
              return { label: `${it} (${labels.good} ${g} · ${labels.bad} ${b})`, n: right[i] === "good" ? g : b, right: true };
            })}
          />
        );
        break;
      }
      case "spot_error":
        body = <Bars total={total} rows={t.lines.map((l, i) => ({ label: l, n: (c as number[])[i] ?? 0, right: i === day.answer }))} />;
        break;
      case "pick_prompt":
        body = <Bars total={total} rows={t.options.map((o, i) => ({ label: `Prompt ${"AB"[i]}: ${o}`, n: (c as number[])[i] ?? 0, right: i === day.answer }))} />;
        break;
      case "poll":
        body = <Bars total={total} rows={t.options.map((o, i) => ({ label: o, n: (c as number[])[i] ?? 0 }))} />;
        break;
      case "quiz":
        body = <Bars total={total} rows={t.questions.map((qq, i) => ({ label: qq.q, n: (c as number[][])[i]?.[qq.answer] ?? 0, right: true }))} />;
        break;
      case "try_it":
        body = <Bars total={total} rows={[5, 4, 3, 2, 1].map((r) => ({ label: `${r} / 5`, n: (c as number[])[r - 1] ?? 0 }))} />;
        break;
      case "reflect":
        body = data?.lines?.length ? (
          <ul className="flex flex-col gap-1.5">
            {data.lines.map((l, i) => (
              <li key={i} className="rounded-xl bg-beige px-3 py-2 text-[0.9rem] text-slate">
                {l}
              </li>
            ))}
          </ul>
        ) : (
          body
        );
        break;
    }
  }

  return (
    <details className="group rounded-2xl border-2 border-slate bg-paper" open={false}>
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-4 py-3">
        <span className="font-mono text-sm font-bold text-coral-deep">D{String(day.day).padStart(2, "0")}</span>
        <span className="min-w-0 flex-1 truncate font-semibold text-slate">{day.title}</span>
        <span className="shrink-0 font-mono text-sm text-muted">{open ? `${total} done` : "locked"}</span>
        <span aria-hidden className="text-muted transition-transform group-open:rotate-180">
          ▾
        </span>
      </summary>
      <div className="border-t-2 border-dashed border-line px-4 py-4">
        <p className="label mb-3 text-[0.6rem] text-muted">
          {t.type.replace("_", " ")}
          {s?.correct !== undefined && day.answer !== null && total ? ` · ${pct(s.correct, total)}% fully right` : ""}
          {t.type === "quiz" && total ? ` · ${pct(s?.correct ?? 0, total)}% got all right` : ""}
        </p>
        {body}
        {day.followup?.type === "poll" && s?.followup && total > 0 && (
          <div className="mt-5">
            <p className="label mb-2 text-[0.6rem] text-muted">{day.followup.prompt}</p>
            <Bars total={total} rows={day.followup.options.map((o, i) => ({ label: o, n: s.followup![i] ?? 0 }))} />
          </div>
        )}
        <Link href={`/day/${day.day}?preview=1`} className="label mt-4 inline-flex min-h-11 items-center text-[0.7rem] text-slate underline decoration-coral underline-offset-4">
          ▶ Preview this day
        </Link>
      </div>
    </details>
  );
}

/** A short, WhatsApp-ready post built only from real counts. Lines with no data are left out. */
function weeklySummary(week: number, data: AdminData): string {
  const first = (week - 1) * 7 + 1;
  const last = Math.min(week * 7, TOTAL_DAYS);
  const get = (n: number) => data.days.find((d) => d.day === n);
  const done = (n: number) => get(n)?.stats.total ?? 0;
  const out: string[] = [`◆ Upskill Street: week ${week} results`, ""];

  if (data.users) out.push(`${data.users} neighbours have joined so far.`);
  if (done(first)) out.push(`${done(first)} did Day ${first}${done(last) ? `, and ${done(last)} made it to Day ${last}` : ""}.`);

  // graded days this week, by share who got it fully right
  const graded = Array.from({ length: last - first + 1 }, (_, i) => first + i)
    .map((n) => ({ n, day: getDay(n), s: get(n)?.stats }))
    .filter((x) => x.day && x.s && x.s.total >= 3 && (x.day.answer !== null || x.day.task.type === "quiz"))
    .map((x) => ({ ...x, p: pct(x.s!.correct ?? 0, x.s!.total) }))
    .sort((a, b) => b.p - a.p);
  if (graded.length) {
    const best = graded[0];
    out.push(`Easiest win: Day ${best.n}, ${best.p}% nailed it.`);
    const hard = graded[graded.length - 1];
    if (graded.length > 1 && hard.p < best.p) out.push(`Trickiest: Day ${hard.n} ${q(hard.day!.title)}, ${hard.p}% got it.`);
  }

  // follow-up polls (Day 7: what will you use next week?)
  for (let n = first; n <= last; n++) {
    const d = getDay(n);
    const f = get(n)?.stats.followup;
    if (d?.followup?.type === "poll" && f && f.some(Boolean)) {
      const top = f.indexOf(Math.max(...f));
      out.push(`Top pick for next week: ${q(d.followup.options[top])} (${f[top]} votes).`);
    }
  }

  // reflect one-liners from the last day of the week (Day 14: what you now do with AI)
  const lines = get(last)?.lines?.slice(0, 3);
  if (lines?.length) {
    out.push("", "What neighbours now do with AI:");
    lines.forEach((l) => out.push(`• ${l}`));
  }

  out.push("");
  if (last < TOTAL_DAYS) out.push(`Day ${last + 1} opens ${istLabel(unlockTime(COURSE.launch_date, last + 1))}. 3 minutes a day. Come along!`);
  else out.push("That's all 14 days. Thank you, street!");
  return out.join("\n");
}
