"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Confetti } from "@/components/Confetti";
import { FizzSays } from "@/components/Fizz";
import { Still } from "@/components/Model";
import { WordSheet } from "@/components/WordSheet";
import { Mission } from "@/components/Mission";
import { Accent, Badge, Button, ButtonLink, Headline, Label } from "@/components/ui";
import { TOTAL_DAYS, type Day } from "@/lib/course";
import { flushQueue, getStatus } from "@/lib/progress";
import type { DayStats } from "@/lib/stats";

type StatsState = { state: "loading" } | { state: "offline" } | { state: "ok"; data: DayStats };

function useDayStats(day: number): StatsState {
  const [s, setS] = useState<StatsState>({ state: "loading" });
  useEffect(() => {
    let live = true;
    (async () => {
      await flushQueue(); // make sure our own answer is counted first
      try {
        const res = await fetch(`/api/stats?day=${day}`, { cache: "no-store" });
        if (!res.ok) throw new Error();
        const data = (await res.json()) as DayStats;
        if (live) setS({ state: "ok", data });
      } catch {
        if (live) setS({ state: "offline" });
      }
    })();
    return () => {
      live = false;
    };
  }, [day]);
  return s;
}

const pct = (n: number, total: number) => (total ? Math.round((n / total) * 100) : 0);

type Street = { text: string; bar?: { pct: number; label: string } };

const quote = (t: string) => `“${t}”`;

/** About the street. Real counts only; otherwise say why there are none. */
function street(day: Day, answer: unknown, followup: unknown, s: StatsState): Street {
  if (s.state === "loading") return { text: "Checking what the street said…" };
  if (s.state === "offline") return { text: "Offline right now. Your answer is saved and will sync." };
  if (!s.data.configured) return { text: "Neighbour counts appear once the app is connected." };
  const { total, correct = 0 } = s.data;
  if (total <= 1) return { text: "You're one of the first today. Check back later." };
  const t = day.task;
  const counts = s.data.counts as number[];
  const played = `${total} neighbours played.`;

  // Day 7 style: show how the street answered the follow-up poll
  if (day.followup?.type === "poll" && typeof followup === "number" && s.data.followup) {
    const f = s.data.followup;
    return { text: played, bar: { pct: pct(f[followup] ?? 0, total), label: `also picked ${quote(day.followup.options[followup])}` } };
  }

  switch (t.type) {
    case "sort":
      return { text: played, bar: { pct: pct(correct, total), label: `got all ${t.items.length} right` } };
    case "quiz":
      return { text: played, bar: { pct: pct(correct, total), label: `got all ${t.questions.length} right` } };
    case "spot_error":
      return { text: played, bar: { pct: pct(correct, total), label: "spotted it" } };
    case "pick_prompt":
      return { text: played, bar: { pct: pct(correct, total), label: "picked the stronger one" } };
    case "poll": {
      if (typeof answer !== "number") return { text: played };
      const top = counts.indexOf(Math.max(...counts));
      const tail = top !== answer ? `Most picked ${quote(t.options[top])}.` : "You're with the crowd.";
      return { text: `${played} ${tail}`, bar: { pct: pct(counts[answer] ?? 0, total), label: "picked the same as you" } };
    }
    case "try_it": {
      const n = counts.reduce((x, y) => x + y, 0);
      if (!n) return { text: played };
      const avg = counts.reduce((sum, c, k) => sum + c * (k + 1), 0) / n;
      return { text: `${n} ratings.`, bar: { pct: Math.round((avg / 5) * 100), label: `street average ${avg.toFixed(1)} / 5` } };
    }
    case "reflect":
      return { text: `${total} neighbours shared theirs.` };
  }
}

function score(day: Day, answer: unknown, correct: boolean | null): { value: string; label: string } {
  const t = day.task;
  if (t.type === "sort") {
    const right = day.answer as ("good" | "bad")[];
    const mine = (answer as ("good" | "bad")[]) ?? [];
    return { value: `${t.items.filter((_, i) => mine[i] === right[i]).length}/${t.items.length}`, label: "Correct" };
  }
  if (t.type === "quiz") {
    const mine = (answer as number[]) ?? [];
    return { value: `${t.questions.filter((q, i) => mine[i] === q.answer).length}/${t.questions.length}`, label: "Correct" };
  }
  if (t.type === "try_it" && typeof answer === "number") return { value: `${answer}/5`, label: "Your rating" };
  if (correct === true) return { value: "✓", label: "Spot on" };
  if (correct === false) return { value: "✕", label: "Next time" };
  return { value: "✓", label: "Done" };
}

function Callout({ children }: { children: React.ReactNode }) {
  return <div className="rounded-2xl border-2 border-dashed border-coral-ink px-4 py-3 text-[0.95rem] leading-snug text-slate">{children}</div>;
}

function Dots({ marks }: { marks: boolean[] }) {
  return (
    <div className="flex items-center gap-1.5" aria-hidden>
      {marks.map((ok, i) => (
        <span key={i} className={`grid h-7 w-7 place-items-center rounded-full border-2 border-slate text-xs font-bold ${ok ? "bg-slate text-beige" : "bg-coral text-navy"}`}>
          {ok ? "✓" : "✕"}
        </span>
      ))}
    </div>
  );
}

/** What you did vs the right answer, per task type. */
function Result({ day, answer }: { day: Day; answer: unknown }) {
  const t = day.task;
  switch (t.type) {
    case "sort": {
      const right = day.answer as ("good" | "bad")[];
      const mine = (answer as ("good" | "bad")[]) ?? [];
      const missed = t.items.findIndex((_, i) => mine[i] !== right[i]);
      const labels = t.labels ?? { good: "Good fit for AI", bad: "Bad fit" };
      return (
        <div className="flex flex-col gap-3">
          <Dots marks={t.items.map((_, i) => mine[i] === right[i])} />
          {missed >= 0 && (
            <Callout>
              {/* works with any bucket names ("Skip AI", "Keep it out"…), not just good/bad fit */}
              <span className="label block text-[0.6rem] text-coral-deep">Answer: {right[missed] === "good" ? labels.good : labels.bad}</span>
              <span className="font-semibold">{quote(t.items[missed])}</span>
            </Callout>
          )}
        </div>
      );
    }
    case "quiz": {
      const mine = (answer as number[]) ?? [];
      const missed = t.questions.findIndex((q, i) => mine[i] !== q.answer);
      return (
        <div className="flex flex-col gap-3">
          <Dots marks={t.questions.map((q, i) => mine[i] === q.answer)} />
          {missed >= 0 && (
            <Callout>
              {t.questions[missed].q} <span className="font-semibold text-coral-ink">{t.questions[missed].options[t.questions[missed].answer]}</span>
            </Callout>
          )}
        </div>
      );
    }
    case "spot_error":
      return (
        <Callout>
          <span className="label block text-[0.6rem] text-coral-deep">The wrong line</span>
          <span className="font-semibold">{quote(t.lines[day.answer as number])}</span>
        </Callout>
      );
    case "pick_prompt":
      return (
        <Callout>
          <span className="label block text-[0.6rem] text-coral-deep">Prompt {"AB"[day.answer as number]} wins</span>
          <span className="line-clamp-2 font-mono text-[0.85rem]">{t.options[day.answer as number]}</span>
        </Callout>
      );
    case "reflect":
      if (typeof answer !== "string") return null;
      return (
        <div className="flex flex-col gap-2">
          <div className="-rotate-1 rounded-2xl border-2 border-slate bg-paper px-4 py-3 shadow-sticker">
            <span className="label block text-[0.6rem] text-muted">You wrote</span>
            <span className="line-clamp-2 text-[0.95rem] leading-snug text-slate">{answer}</span>
          </div>
          {t.example && (
            <p className="line-clamp-2 px-1 text-[0.85rem] leading-snug text-muted [@media(max-height:780px)]:hidden">
              <span className="label text-[0.6rem]">Another way: </span>
              {t.example}
            </p>
          )}
        </div>
      );
    default:
      return null;
  }
}

export function See({
  day,
  answer,
  followup,
  correct,
  revisit,
  practice,
  onWatchAgain,
  onTryAgain,
  preview,
  onPreviewAgain,
}: {
  day: Day;
  answer: unknown;
  followup?: unknown;
  correct: boolean | null;
  revisit?: boolean;
  /** result of a practice round: shown, not saved */
  practice?: boolean;
  onWatchAgain?: () => void;
  onTryAgain?: () => void;
  /** committee preview from /admin */
  preview?: boolean;
  onPreviewAgain?: () => void;
}) {
  const s = useDayStats(day.day);
  const [word, setWord] = useState(false);
  const mood = correct === false ? "oops" : "happy";
  const status = getStatus();
  const canDoMore = !revisit && status.next && !status.restingThisVisit;
  const sc = score(day, answer, correct);
  const st = street(day, answer, followup, s);

  let title: React.ReactNode;
  if (correct === true) title = <>Nailed <Accent>it.</Accent></>;
  else if (correct === false) title = <>So <Accent>close.</Accent></>;
  else if (day.task.type === "try_it") title = <>Nice <Accent>one.</Accent></>;
  else title = <>Thanks for <Accent>sharing.</Accent></>;

  return (
    <div className="mt-1 flex min-h-0 flex-1 flex-col">
      {correct === true && (!revisit || practice) && <Confetti />}
      <div className="stagger flex shrink-0 flex-col gap-3">
        <div className="relative flex items-center gap-4">
          <Badge value={sc.value} label={sc.label} size={76} className="stamp-in" />
          {/* title with its tag underneath, so a long title never runs under the tag */}
          <div className="flex min-w-0 flex-col items-start gap-2">
            <Headline className="!text-[2.1rem] leading-[1.05]">{title}</Headline>
            {preview ? (
              <span className="label rounded-full border-2 border-dashed border-slate bg-paper px-2.5 py-1 text-[0.62rem] text-slate">Admin preview · not saved</span>
            ) : practice ? (
              <span className="label rounded-full border-2 border-dashed border-slate bg-paper px-2.5 py-1 text-[0.62rem] text-slate">Practice · not saved</span>
            ) : revisit ? (
              <span className="label rounded-full border-2 border-slate bg-paper px-2.5 py-1 text-[0.62rem] text-slate">Your answer</span>
            ) : status.streak.count > 0 ? (
              <span className="pop-in label rounded-full border-2 border-slate bg-paper px-2.5 py-1 text-[0.62rem] text-slate shadow-stamp" style={{ animationDelay: "0.5s" }}>
                🔥 {status.streak.count}-day streak
              </span>
            ) : null}
          </div>
        </div>

        <Result day={day} answer={answer} />

        <div>
          <Label>Why</Label>
          <p className="mt-1 text-[0.95rem] leading-snug text-slate">{day.explanation}</p>
        </div>

        <div>
          <Label>The street</Label>
          {st.bar ? (
            <div className="mt-2">
              <div className="h-4 overflow-hidden rounded-full border-2 border-slate bg-paper">
                <div className="h-full bg-coral" style={{ width: `${st.bar.pct}%` }} />
              </div>
              <p className="mt-1.5 text-sm text-slate">
                <span className="font-mono font-bold">{st.bar.pct}%</span> {st.bar.label} · {st.text}
              </p>
            </div>
          ) : (
            <p className="mt-1 pr-20 text-[0.95rem] text-muted">{st.text}</p>
          )}
        </div>

        {day.tech && (
          <button
            type="button"
            onClick={() => setWord(true)}
            className="squish flex items-center gap-3 rounded-2xl border-2 border-slate bg-[#1B232C] px-3.5 py-2.5 text-left text-[#F1E6D0] shadow-stamp"
          >
            <Still name="chip" size={44} tone="dark" className="-my-1.5" />
            <span className="min-w-0 flex-1 text-[0.9rem] leading-tight">
              <span className="label block text-[0.56rem] opacity-70">Word of the day unlocked</span>
              <span className="font-mono font-bold text-[#F08A6B]">{day.tech.term}</span> <span className="opacity-85">· {day.tech.full}</span>
            </span>
            <span className="label shrink-0 rounded-full bg-[#F08A6B] px-2.5 py-1 text-[0.56rem] text-[#1B232C]">Explain ›</span>
          </button>
        )}

        {!preview && day.target && <Mission day={day} compact />}
        {word && day.tech && <WordSheet day={day} onClose={() => setWord(false)} />}
      </div>

      <FizzSays className="mt-auto pt-1" width={64} mood={mood}>
        {correct === false ? "Close. Here's the trick: it's in the why." : day.fizz_line}
      </FizzSays>

      {preview ? (
        <>
          <div className="mt-4 flex shrink-0 gap-2">
            <Button variant="ghost" className="flex-1 !px-3" onClick={onPreviewAgain}>
              ↺ Start over
            </Button>
            {day.day < TOTAL_DAYS ? (
              <ButtonLink href={`/day/${day.day + 1}?preview=1`} className="flex-1 !px-3">
                Day {day.day + 1} →
              </ButtonLink>
            ) : (
              <ButtonLink href="/admin" className="flex-1 !px-3">
                Done
              </ButtonLink>
            )}
          </div>
          <Link href="/admin" className="label mx-auto inline-flex min-h-11 shrink-0 items-center text-muted underline decoration-coral underline-offset-4">
            Back to admin
          </Link>
        </>
      ) : onWatchAgain && onTryAgain ? (
        <>
          {/* reviewing a finished day: replay the story or practise the task */}
          <div className="mt-4 flex shrink-0 gap-2">
            <Button variant="ghost" className="flex-1 !px-3" onClick={onWatchAgain}>
              ▶ Replay
            </Button>
            <Button className="flex-1 !px-3" onClick={onTryAgain}>
              ↻ Try again
            </Button>
          </div>
          <Link href="/today" className="label mx-auto inline-flex min-h-11 shrink-0 items-center text-muted underline decoration-coral underline-offset-4">
            Back to today
          </Link>
        </>
      ) : (
        <>
          <ButtonLink href="/today" className="mt-4 shrink-0">
            {canDoMore ? `Next: Day ${status.next}` : "See you tomorrow"}
          </ButtonLink>
          <Link href="/progress" className="label mx-auto inline-flex min-h-11 shrink-0 items-center text-muted underline decoration-coral underline-offset-4">
            My street
          </Link>
        </>
      )}
    </div>
  );
}
