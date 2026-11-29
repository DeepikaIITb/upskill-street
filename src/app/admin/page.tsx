"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { FizzSays } from "@/components/Fizz";
import { Accent, Button, Headline, TopBar } from "@/components/ui";
import { COURSE, getDay, TOTAL_DAYS, type Day } from "@/lib/course";
import { istLabel, unlockTime } from "@/lib/schedule";
import type { DayStats } from "@/lib/stats";

type AdminDay = { day: number; stats: DayStats; lines?: string[] };
type FeedbackDay = { day: number; count: number; avg: number; dist: number[]; comments: { stars: number; comment: string; lang: string }[] };
type AdminData = { configured?: boolean; users: number; unlocked: number; days: AdminDay[]; feedback?: FeedbackDay[] };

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
    <div className="relative mx-auto min-h-dvh w-full max-w-7xl">
      <main className="relative flex flex-col px-6 pt-4 pb-6 lg:h-dvh lg:px-10">
        <TopBar
          right={
            <>
              {/* jump to the app residents use; a new tab, so the dashboard stays open */}
              <a
                href="/today"
                target="_blank"
                rel="noopener"
                aria-label="Open the user app in a new tab"
                className="inline-flex min-h-11 items-center gap-1.5 rounded-full border-2 border-slate bg-coral px-3 text-[0.85rem] font-semibold whitespace-nowrap text-white sm:px-4"
              >
                <span className="sm:hidden">App ↗</span>
                <span className="hidden sm:inline">Open user app ↗</span>
              </a>
              <span className="label hidden rounded-full border-2 border-slate px-3 py-1 text-[0.6rem] text-slate sm:inline">Admin</span>
            </>
          }
        />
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

/* ---------- laptop dashboard: big numbers, charts, then detail on demand ---------- */

/** One headline number. `hero` is the single big lead figure. */
function Tile({ value, label, sub, hero = false, meter }: { value: string; label: string; sub?: string; hero?: boolean; meter?: number }) {
  return (
    <div className={`flex flex-col rounded-3xl border-2 border-slate bg-paper p-5 ${hero ? "lg:col-span-2" : ""}`}>
      <p className="text-[0.85rem] text-muted">{label}</p>
      <p className={`mt-2 font-sans leading-none font-semibold text-slate ${hero ? "text-[3.6rem]" : "text-[2.4rem]"}`}>{value}</p>
      {meter !== undefined && (
        <span className="mt-3 block h-2 overflow-hidden rounded-full bg-coral/20" aria-hidden>
          <span className="block h-full rounded-full bg-coral" style={{ width: `${Math.min(100, meter)}%` }} />
        </span>
      )}
      {sub && <p className="mt-auto pt-2 text-[0.8rem] text-muted">{sub}</p>}
    </div>
  );
}

/** Completions per day as columns. Locked days are empty outlines; hover or focus a column for the numbers. */
function CompletionChart({ data, done }: { data: AdminData; done: (n: number) => number }) {
  const max = Math.max(1, ...Array.from({ length: TOTAL_DAYS }, (_, i) => done(i + 1)));
  const day1 = done(1);
  const ticks = [0, Math.round(max / 2), max].filter((v, i, a) => a.indexOf(v) === i);
  return (
    <section className="flex flex-col rounded-3xl border-2 border-slate bg-paper p-5 lg:col-span-8 lg:min-h-0">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-[1.05rem] font-semibold text-slate">People who finished each day</h2>
        <p className="text-[0.8rem] text-muted">Hover a day for details</p>
      </div>
      <div className="mt-4 grid min-h-0 flex-1 grid-cols-[2rem_1fr] grid-rows-[1fr_auto] gap-x-2">
        {/* y axis */}
        <div className="relative min-h-40 text-right font-mono text-[0.7rem] text-muted" aria-hidden>
          {ticks.map((v) => (
            <span key={v} className="absolute right-0 -translate-y-1/2" style={{ top: `${100 - (v / max) * 100}%` }}>
              {v}
            </span>
          ))}
        </div>
        <div className="relative min-h-40">
          {/* recessive gridlines */}
          {ticks.map((v) => (
            <span key={v} aria-hidden className="absolute inset-x-0 border-t border-line" style={{ top: `${100 - (v / max) * 100}%` }} />
          ))}
          <ol className="absolute inset-0 flex items-end gap-1.5" aria-label="Completions by day">
            {Array.from({ length: TOTAL_DAYS }, (_, i) => i + 1).map((n) => {
              const v = done(n);
              const open = n <= data.unlocked;
              const h = open ? Math.max(v ? 3 : 0, (v / max) * 100) : 100;
              const tip = open ? `Day ${n}: ${v} finished${day1 && n > 1 ? ` · ${pct(v, day1)}% of Day 1` : ""}` : `Day ${n}: not open yet`;
              return (
                <li key={n} className="group relative flex h-full flex-1 flex-col items-center justify-end" tabIndex={0} aria-label={tip}>
                  {open && v > 0 && <span className="mb-1 font-mono text-[0.72rem] text-slate">{v}</span>}
                  <span
                    className={`w-full max-w-9 rounded-t-[4px] transition-opacity group-hover:opacity-80 ${open ? "bg-coral" : "border-2 border-dashed border-line bg-transparent"}`}
                    style={{ height: `${open ? h : 18}%` }}
                  />
                  <span className="pointer-events-none absolute bottom-full z-10 mb-2 hidden w-max rounded-lg bg-navy px-2.5 py-1.5 text-[0.75rem] text-white shadow-stamp group-hover:block group-focus:block">
                    <strong className="font-semibold">{open ? v : "—"}</strong> <span className="opacity-80">{tip.replace(/^Day \d+: \d+ /, "")}</span>
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
        <span aria-hidden />
        <div>
          <ol className="mt-2 flex gap-1.5 font-mono text-[0.7rem] text-muted" aria-hidden>
            {Array.from({ length: TOTAL_DAYS }, (_, i) => (
              <li key={i} className="flex-1 text-center">
                {i + 1}
              </li>
            ))}
          </ol>
        </div>
      </div>
      <p className="mt-3 flex items-center gap-4 text-[0.78rem] text-muted">
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-[3px] bg-coral" /> Finished
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-[3px] border-2 border-dashed border-line" /> Not open yet
        </span>
      </p>
    </section>
  );
}

/** Feedback after Day 1, 3, 7, 14: average stars per checkpoint, then the spread and comments for the one picked. */
function FeedbackChart({ items }: { items: FeedbackDay[] }) {
  const [open, setOpen] = useState(items[0]?.day ?? 1);
  const cur = items.find((f) => f.day === open);
  return (
    <section className="flex flex-col rounded-3xl border-2 border-slate bg-paper p-5 lg:col-span-4 lg:min-h-0">
      <h2 className="text-[1.05rem] font-semibold text-slate">How people rated it</h2>
      <ul className="mt-3 flex shrink-0 flex-col gap-1">
        {items.map((f) => (
          <li key={f.day}>
            <button
              type="button"
              onClick={() => setOpen(f.day)}
              aria-pressed={open === f.day}
              className={`grid w-full grid-cols-[5.2rem_1fr_3.2rem] items-center gap-3 rounded-xl px-2 py-1.5 text-left ${open === f.day ? "bg-beige" : ""}`}
            >
              <span className="text-[0.85rem] text-slate">After Day {f.day}</span>
              <span className="h-2.5 overflow-hidden rounded-full bg-coral/20" aria-hidden>
                <span className="block h-full rounded-full bg-coral" style={{ width: `${(f.avg / 5) * 100}%` }} />
              </span>
              <span className="text-right text-[0.85rem] font-semibold text-slate">{f.count ? `${f.avg.toFixed(1)}★` : "–"}</span>
            </button>
          </li>
        ))}
      </ul>
      {cur && (
        <div className="mt-3 flex min-h-0 flex-1 flex-col border-t border-line pt-3">
          <p className="text-[0.8rem] text-muted">
            After Day {cur.day} · {cur.count} {cur.count === 1 ? "rating" : "ratings"}
          </p>
          {cur.count > 0 ? (
            <>
              <ol className="mt-2 flex h-16 shrink-0 items-end gap-2" aria-label="Ratings from 1 to 5 stars">
                {[1, 2, 3, 4, 5].map((n) => {
                  const v = cur.dist[n - 1];
                  const top = Math.max(1, ...cur.dist);
                  return (
                    <li key={n} className="group relative flex h-full flex-1 flex-col items-center justify-end" tabIndex={0} aria-label={`${n} stars: ${v}`}>
                      {v > 0 && <span className="mb-0.5 font-mono text-[0.7rem] text-slate">{v}</span>}
                      <span className="w-full rounded-t-[4px] bg-coral" style={{ height: `${(v / top) * 100}%`, minHeight: v ? 3 : 0 }} />
                    </li>
                  );
                })}
              </ol>
              <ol className="mt-1 flex gap-2 text-[0.7rem] text-muted" aria-hidden>
                {[1, 2, 3, 4, 5].map((n) => (
                  <li key={n} className="flex-1 text-center">
                    {n}★
                  </li>
                ))}
              </ol>
              {cur.comments.length > 0 && (
                <ul className="mt-3 flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto pr-1">
                  {cur.comments.map((c, i) => (
                    <li key={i} lang={c.lang} className="rounded-xl bg-beige px-3 py-2 text-[0.88rem] leading-snug text-slate">
                      <span className="mr-1 text-coral">{"★".repeat(c.stars)}</span>
                      {c.comment}
                    </li>
                  ))}
                </ul>
              )}
            </>
          ) : (
            <p className="mt-2 text-[0.88rem] text-muted">No ratings yet.</p>
          )}
        </div>
      )}
    </section>
  );
}

/** the one number that sums up a day: share fully right (graded days), else how many took part */
function dayScore(day: Day, s?: DayStats) {
  const total = s?.total ?? 0;
  const graded = day.answer !== null || day.task.type === "quiz";
  return { total, graded, right: graded && total ? pct(s?.correct ?? 0, total) : null };
}

/** 14 small tiles; pick one to see its answers in full underneath */
function DayGrid({ data, byDay }: { data: AdminData; byDay: Map<number, AdminDay> }) {
  const [pick, setPick] = useState<number | null>(1);
  const picked = pick ? COURSE.days.find((d) => d.day === pick) : undefined;
  return (
    <section className="flex flex-col lg:min-h-0 lg:flex-1">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-[1.05rem] font-semibold text-slate">Answers by day</h2>
        <p className="text-[0.8rem] text-muted">Bar = share who got it fully right · click a day for its answers</p>
      </div>
      <ol className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
        {COURSE.days.map((d) => {
          const open = d.day <= data.unlocked;
          const { total, graded, right } = dayScore(d, byDay.get(d.day)?.stats);
          return (
            <li key={d.day}>
              <button
                type="button"
                disabled={!open}
                onClick={() => setPick(pick === d.day ? null : d.day)}
                aria-pressed={pick === d.day}
                className={`flex h-full min-h-24 w-full flex-col justify-between rounded-2xl border-2 p-2.5 text-left transition-colors ${pick === d.day ? "border-slate bg-band/40" : open ? "border-slate bg-paper hover:bg-beige" : "border-dashed border-line opacity-60"}`}
              >
                <span className="flex items-center justify-between">
                  <span className="font-mono text-[0.75rem] font-bold text-coral-deep">D{String(d.day).padStart(2, "0")}</span>
                  <span className="text-[0.75rem] text-muted">{open ? `${total} done` : "locked"}</span>
                </span>
                <span className="mt-1 line-clamp-2 text-[0.82rem] leading-tight text-slate">{d.title}</span>
                <span className="mt-2 flex items-center gap-2">
                  {graded ? (
                    <>
                      <span className="h-2 flex-1 overflow-hidden rounded-full bg-coral/20" aria-hidden>
                        <span className="block h-full rounded-full bg-coral" style={{ width: `${right ?? 0}%` }} />
                      </span>
                      <span className="w-9 text-right text-[0.75rem] font-semibold text-slate">{right === null ? "–" : `${right}%`}</span>
                    </>
                  ) : (
                    <span className="text-[0.72rem] text-muted">{d.task.type === "reflect" ? "Open answers" : d.task.type === "poll" ? "Poll" : "Rating"}</span>
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      {picked && (
        <div className="rise-in mt-3 flex flex-col rounded-3xl border-2 border-slate bg-paper p-5 lg:min-h-0 lg:flex-1">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="text-[1.05rem] font-semibold text-slate">
              Day {picked.day}: {picked.title}
            </h3>
            <Link href={`/day/${picked.day}?preview=1`} className="text-[0.85rem] text-slate underline decoration-coral underline-offset-4">
              ▶ Preview this day
            </Link>
          </div>
          <div className="mt-3 min-h-0 flex-1 overflow-y-auto pr-1">
            <DayDetail day={picked} data={byDay.get(picked.day)} />
          </div>
        </div>
      )}
    </section>
  );
}

function Dashboard({ data, onRefresh, busy }: { data: AdminData; onRefresh: () => void; busy: boolean }) {
  const byDay = new Map(data.days.map((d) => [d.day, d]));
  const done = (n: number) => byDay.get(n)?.stats.total ?? 0;
  const day1 = done(1);
  const [week, setWeek] = useState(Math.min(2, Math.max(1, Math.ceil(data.unlocked / 7))));
  const summary = weeklySummary(week, data);
  const [copied, setCopied] = useState(false);
  const [tab, setTab] = useState<"overview" | "answers" | "whatsapp">("overview");
  const fb = data.feedback ?? [];
  const ratings = fb.reduce((a, f) => a + f.count, 0);
  const avg = ratings ? fb.reduce((a, f) => a + f.avg * f.count, 0) / ratings : 0;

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
    <div className="flex flex-col gap-4 lg:min-h-0 lg:flex-1">
      <div className="flex shrink-0 flex-wrap items-end justify-between gap-4">
        <Headline size="lg">
          How the street is <Accent>doing.</Accent>
        </Headline>
        <div className="flex flex-wrap items-center gap-3">
          <nav aria-label="Preview any day" className="flex flex-wrap items-center gap-1">
            <span className="mr-1 text-[0.8rem] text-muted">Preview</span>
            {COURSE.days.map((d) => (
              <Link
                key={d.day}
                href={`/day/${d.day}?preview=1`}
                aria-label={`Preview Day ${d.day}: ${d.title}`}
                className={`grid h-7 w-7 place-items-center rounded-full font-mono text-[0.7rem] font-bold ${d.day <= data.unlocked ? "bg-coral text-white" : "border border-dashed border-muted text-muted"}`}
              >
                {d.day}
              </Link>
            ))}
          </nav>
          <button onClick={onRefresh} disabled={busy} className="min-h-11 rounded-full border-2 border-slate px-4 text-[0.85rem] font-semibold text-slate">
            {busy ? "Loading…" : "↻ Refresh"}
          </button>
        </div>
      </div>

      {data.configured === false && (
        <p className="rounded-2xl border-2 border-dashed border-coral-ink px-4 py-3 text-[0.95rem] text-slate">No database connected yet, so the numbers below are all zero. Day previews still work.</p>
      )}

      <div role="tablist" aria-label="Dashboard views" className="flex shrink-0 gap-1 border-b border-line">
        {(
          [
            ["overview", "Overview"],
            ["answers", "Answers by day"],
            ["whatsapp", "WhatsApp summary"],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            role="tab"
            aria-selected={tab === k}
            onClick={() => setTab(k)}
            className={`-mb-px min-h-11 border-b-[3px] px-4 text-[0.92rem] font-semibold ${tab === k ? "border-coral text-slate" : "border-transparent text-muted"}`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <div role="tabpanel" className="flex flex-col gap-4 lg:min-h-0 lg:flex-1">
          <div className="grid shrink-0 grid-cols-2 gap-4 lg:grid-cols-6">
            <Tile hero value={data.users.toLocaleString("en-IN")} label="Neighbours joined" sub={data.users ? `${pct(day1, data.users)}% of them did Day 1` : "Waiting for the first sign-up"} />
            <Tile value={String(day1)} label="Did Day 1" />
            <Tile value={String(done(TOTAL_DAYS))} label={`Finished all ${TOTAL_DAYS}`} sub={day1 ? `${pct(done(TOTAL_DAYS), day1)}% of Day 1` : undefined} />
            <Tile value={ratings ? `${avg.toFixed(1)}★` : "–"} label="Average rating" sub={`${ratings} ${ratings === 1 ? "rating" : "ratings"}`} />
            <Tile value={`${data.unlocked}/${TOTAL_DAYS}`} label="Days open" meter={(data.unlocked / TOTAL_DAYS) * 100} />
          </div>
          <div className="grid gap-4 lg:min-h-0 lg:flex-1 lg:grid-cols-12">
            <CompletionChart data={data} done={done} />
            <FeedbackChart items={fb.length ? fb : [1, 3, 7, 14].map((d) => ({ day: d, count: 0, avg: 0, dist: [0, 0, 0, 0, 0], comments: [] }))} />
          </div>
        </div>
      )}

      {tab === "answers" && (
        <div role="tabpanel" className="flex flex-col lg:min-h-0 lg:flex-1">
          <DayGrid data={data} byDay={byDay} />
        </div>
      )}

      {tab === "whatsapp" && (
        <section role="tabpanel" className="rounded-3xl border-2 border-slate bg-paper p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-[1.05rem] font-semibold text-slate">Ready to post in the society group</h2>
            <div className="flex gap-1" role="group" aria-label="Which week">
              {[1, 2].map((w) => (
                <button
                  key={w}
                  aria-pressed={week === w}
                  onClick={() => setWeek(w)}
                  className={`min-h-10 rounded-full border-2 border-slate px-4 text-[0.85rem] font-semibold ${week === w ? "bg-slate text-beige" : "text-slate"}`}
                >
                  Week {w}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-3 grid gap-4 lg:grid-cols-[1fr_16rem]">
            <textarea
              id="summary"
              readOnly
              value={summary}
              rows={10}
              className="w-full resize-none rounded-xl border-2 border-dashed border-slate/50 bg-beige p-3 font-mono text-[0.9rem] leading-relaxed text-slate"
            />
            <div className="flex flex-col gap-3">
              <Button onClick={copy}>{copied ? "Copied ✓" : "Copy"}</Button>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(summary)}`}
                target="_blank"
                rel="noreferrer"
                className="squish inline-flex min-h-14 items-center justify-center rounded-full border-2 border-slate/70 px-4 text-lg font-bold text-slate"
              >
                Open WhatsApp
              </a>
            </div>
          </div>
        </section>
      )}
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

function DayDetail({ day, data }: { day: Day; data?: AdminDay }) {
  const s = data?.stats;
  const total = s?.total ?? 0;
  const t = day.task;
  let body: React.ReactNode = <p className="text-sm text-muted">No answers yet.</p>;

  if (s && total > 0) {
    const c = s.counts;
    switch (t.type) {
      case "sort": {
        const right = day.answer as ("good" | "bad")[];
        const labels = t.labels ?? { good: "Good for AI", bad: "Not for AI" };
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
    <>
      <p className="mb-3 text-[0.8rem] text-muted">
        {total} {total === 1 ? "person" : "people"} · {t.type.replace("_", " ")}
        {s?.correct !== undefined && day.answer !== null && total ? ` · ${pct(s.correct, total)}% fully right` : ""}
        {t.type === "quiz" && total ? ` · ${pct(s?.correct ?? 0, total)}% got all right` : ""}
      </p>
      {body}
      {day.followup?.type === "poll" && s?.followup && total > 0 && (
        <div className="mt-5">
          <p className="mb-2 text-[0.8rem] text-muted">{day.followup.prompt}</p>
          <Bars total={total} rows={day.followup.options.map((o, i) => ({ label: o, n: s.followup![i] ?? 0 }))} />
        </div>
      )}
    </>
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
