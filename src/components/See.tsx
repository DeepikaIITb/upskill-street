"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Confetti } from "@/components/Confetti";
import { Still } from "@/components/Model";
import { WordSheet } from "@/components/WordSheet";
import { FeedbackSheet } from "@/components/FeedbackSheet";
import { useT } from "@/lib/i18n";
import { Mission, useMissionDone } from "@/components/Mission";
import { Accent, Badge, Button, ButtonLink, Headline, Label } from "@/components/ui";
import { TOTAL_DAYS, type Day } from "@/lib/course";
import { topicOf } from "@/lib/topics";
import { feedbackDue, flushQueue, getStatus, lessonState, nextIn, nextOpening } from "@/lib/progress";
import { pointsOf, type DayStats } from "@/lib/stats";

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

type Tr = (en: string, hi: string) => string;

/** About the street. Real counts only; otherwise say why there are none. */
function street(day: Day, answer: unknown, followup: unknown, s: StatsState, tr: Tr): Street {
  if (s.state === "loading") return { text: tr("Checking what the street said…", "देख रहे हैं कि स्ट्रीट ने क्या कहा…") };
  if (s.state === "offline") return { text: tr("Offline right now. Your answer is saved and will sync.", "अभी इंटरनेट नहीं है. आपका जवाब सेव है, बाद में सिंक हो जाएगा.") };
  if (!s.data.configured) return { text: tr("Neighbour counts appear once the app is connected.", "ऐप कनेक्ट होते ही पड़ोसियों के नंबर दिखेंगे.") };
  const { total, correct = 0 } = s.data;
  if (total <= 1) return { text: tr("You're one of the first today. Check back later.", "आज आप सबसे पहले वालों में हैं. थोड़ी देर बाद देखिए.") };
  const t = day.task;
  const counts = s.data.counts as number[];
  const played = tr(`${total} neighbours played.`, `${total} पड़ोसियों ने खेला.`);

  // Day 7 style: show how the street answered the follow-up poll
  if (day.followup?.type === "poll" && typeof followup === "number" && s.data.followup) {
    const f = s.data.followup;
    return { text: played, bar: { pct: pct(f[followup] ?? 0, total), label: tr(`also picked ${quote(day.followup.options[followup])}`, `लोगों ने भी ${quote(day.followup.options[followup])} चुना`) } };
  }

  switch (t.type) {
    case "sort":
      return { text: played, bar: { pct: pct(correct, total), label: tr(`got all ${t.items.length} right`, `लोगों के सारे ${t.items.length} सही`) } };
    case "quiz":
      return { text: played, bar: { pct: pct(correct, total), label: tr(`got all ${t.questions.length} right`, `लोगों के सारे ${t.questions.length} सही`) } };
    case "spot_error":
      return { text: played, bar: { pct: pct(correct, total), label: tr("spotted it", "लोगों ने ढूँढ लिया") } };
    case "pick_prompt":
      return { text: played, bar: { pct: pct(correct, total), label: tr("picked the stronger one", "लोगों ने बेहतर वाला चुना") } };
    case "poll": {
      if (typeof answer !== "number") return { text: played };
      const top = counts.indexOf(Math.max(...counts));
      const tail = top !== answer ? tr(`Most picked ${quote(t.options[top])}.`, `ज़्यादातर ने ${quote(t.options[top])} चुना.`) : tr("You're with the crowd.", "आप भी ज़्यादातर लोगों के साथ हैं.");
      return { text: `${played} ${tail}`, bar: { pct: pct(counts[answer] ?? 0, total), label: tr("picked the same as you", "लोगों ने आप जैसा ही चुना") } };
    }
    case "try_it": {
      const n = counts.reduce((x, y) => x + y, 0);
      if (!n) return { text: played };
      const avg = counts.reduce((sum, c, k) => sum + c * (k + 1), 0) / n;
      return { text: tr(`${n} ratings.`, `${n} रेटिंग.`), bar: { pct: Math.round((avg / 5) * 100), label: tr(`street average ${avg.toFixed(1)} / 5`, `स्ट्रीट का औसत ${avg.toFixed(1)} / 5`) } };
    }
    case "reflect":
      return { text: tr(`${total} neighbours shared theirs.`, `${total} पड़ोसियों ने अपनी बात शेयर की.`) };
  }
}

function score(day: Day, answer: unknown, correct: boolean | null, tr: Tr): { value: string; label: string } {
  const p = pointsOf(day, answer);
  if (p && p.total > 1) return { value: `${p.right}/${p.total}`, label: tr("Correct", "सही") };
  if (day.task.type === "try_it" && typeof answer === "number") return { value: `${answer}/5`, label: tr("Your rating", "आपकी रेटिंग") };
  if (correct === true) return { value: "✓", label: tr("Spot on", "बिल्कुल सही") };
  if (correct === false) return { value: "✓", label: tr("Learned", "सीख लिया") };
  return { value: "✓", label: tr("Done", "हो गया") };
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
  const tr = useT();
  const t = day.task;
  switch (t.type) {
    case "sort": {
      const right = day.answer as ("good" | "bad")[];
      const mine = (answer as ("good" | "bad")[]) ?? [];
      const missed = t.items.findIndex((_, i) => mine[i] !== right[i]);
      const labels = t.labels ?? { good: tr("Good for AI", "AI के लिए सही"), bad: tr("Not for AI", "AI के लिए नहीं") };
      return (
        <div className="flex flex-col gap-3">
          <Dots marks={t.items.map((_, i) => mine[i] === right[i])} />
          {missed >= 0 && (
            <Callout>
              {/* works with any bucket names ("Skip AI", "Keep it out"…), not just good/bad fit */}
              <span className="label block text-[0.6rem] text-coral-deep">{tr("Answer", "सही जवाब")}: {right[missed] === "good" ? labels.good : labels.bad}</span>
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
          <span className="label block text-[0.6rem] text-coral-deep">{tr("The wrong line", "ग़लत लाइन")}</span>
          <span className="font-semibold">{quote(t.lines[day.answer as number])}</span>
        </Callout>
      );
    case "pick_prompt":
      return (
        <Callout>
          <span className="label block text-[0.6rem] text-coral-deep">{tr(`Prompt ${"AB"[day.answer as number]} wins`, `प्रॉम्प्ट ${"AB"[day.answer as number]} बेहतर है`)}</span>
          <span className="line-clamp-2 font-mono text-[0.85rem]">{t.options[day.answer as number]}</span>
        </Callout>
      );
    case "reflect":
      if (typeof answer !== "string") return null;
      return (
        <div className="flex flex-col gap-2">
          <div className="-rotate-1 rounded-2xl border-2 border-slate bg-paper px-4 py-3 shadow-sticker">
            <span className="label block text-[0.6rem] text-muted">{tr("You wrote", "आपने लिखा")}</span>
            <span className="line-clamp-2 text-[0.95rem] leading-snug text-slate">{answer}</span>
          </div>
          {t.example && (
            <p className="line-clamp-2 px-1 text-[0.85rem] leading-snug text-muted [@media(max-height:780px)]:hidden">
              <span className="label text-[0.6rem]">{tr("Another way: ", "दूसरा तरीक़ा: ")}</span>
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
  const tr = useT();
  const router = useRouter();
  const [ask, setAsk] = useState(false);
  const [word, setWord] = useState(false);
  const status = getStatus();
  const missionDone = useMissionDone(day.day);
  // straight on to the next lesson of this topic only if it's already open; new lessons open one a day
  const nextLesson = nextIn(topicOf(day.day).id);
  const nextOpen = nextLesson !== null && lessonState(nextLesson) === "open";
  const canDoMore = !revisit && nextOpen;
  const seeYouTomorrow = !revisit && !preview && nextLesson !== null && !nextOpen;
  const nextHref = day.day === TOTAL_DAYS ? "/done" : canDoMore ? `/day/${nextLesson}` : "/today";
  const sc = score(day, answer, correct, tr);
  const st = street(day, answer, followup, s, tr);

  // lead with what she finished, never with what she missed
  let title: React.ReactNode;
  if (tr.hi) {
    if (correct === true) title = <>बिल्कुल <Accent>सही!</Accent></>;
    else if (missionDone && day.target) title = <>पाठ और मिशन, <Accent>दोनों पूरे!</Accent></>;
    else if (correct === false) title = <>पाठ <Accent>पूरा. शाबाश!</Accent></>;
    else if (day.task.type === "try_it") title = <>बहुत <Accent>बढ़िया.</Accent></>;
    else title = <>शेयर करने के लिए <Accent>शुक्रिया.</Accent></>;
  } else if (correct === true) title = <>Nailed <Accent>it.</Accent></>;
  else if (missionDone && day.target) title = <>Lesson and mission, <Accent>both done!</Accent></>;
  else if (correct === false) title = <>Lesson <Accent>done. Well done!</Accent></>;
  else if (day.task.type === "try_it") title = <>Nice <Accent>one.</Accent></>;
  else title = <>Thanks for <Accent>sharing.</Accent></>;

  const opens = nextOpening();
  const opensToday = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(opens) === new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());

  return (
    <div className="mt-1 flex min-h-0 flex-1 flex-col">
      {correct === true && (!revisit || practice) && <Confetti />}
      <div className="stagger flex shrink-0 flex-col gap-3">
        {/* the mission comes first, then the summary; it glows until it's done */}
        {!preview && day.target && <Mission day={day} compact />}

        <div className="relative flex items-center gap-4">
          <Badge value={sc.value} label={sc.label} size={76} className="stamp-in" />
          {/* title with its tag underneath, so a long title never runs under the tag */}
          <div className="flex min-w-0 flex-col items-start gap-2">
            <Headline className="!text-[2.1rem] leading-[1.05]">{title}</Headline>
            {preview ? (
              <span className="label rounded-full border-2 border-dashed border-slate bg-paper px-2.5 py-1 text-[0.62rem] text-slate">{tr("Admin preview · not saved", "एडमिन प्रीव्यू · सेव नहीं")}</span>
            ) : practice ? (
              <span className="label rounded-full border-2 border-dashed border-slate bg-paper px-2.5 py-1 text-[0.62rem] text-slate">{tr("Practice · not saved", "प्रैक्टिस · सेव नहीं")}</span>
            ) : revisit ? (
              <span className="label rounded-full border-2 border-slate bg-paper px-2.5 py-1 text-[0.62rem] text-slate">{tr("Your answer", "आपका जवाब")}</span>
            ) : status.streak.count > 0 ? (
              <span className="pop-in label rounded-full border-2 border-slate bg-paper px-2.5 py-1 text-[0.62rem] text-slate shadow-stamp" style={{ animationDelay: "0.5s" }}>
                🔥 {tr(`${status.streak.count}-day streak`, `लगातार ${status.streak.count} दिन`)}
              </span>
            ) : null}
          </div>
        </div>

        <Result day={day} answer={answer} />

        <div>
          <Label>{tr("Why", "क्यों")}</Label>
          <p className="mt-1 text-[0.95rem] leading-snug text-slate">{day.explanation}</p>
        </div>

        {st.bar && (
          <div>
            <Label>{tr("The street", "स्ट्रीट")}</Label>
            <div className="mt-2">
              <div className="h-3 overflow-hidden rounded-full bg-slate/15">
                <div className="h-full rounded-full bg-coral" style={{ width: `${st.bar.pct}%` }} />
              </div>
              <p className="mt-1.5 text-sm text-slate">
                <span className="font-mono font-bold">{st.bar.pct}%</span> {st.bar.label} · {st.text}
              </p>
            </div>
          </div>
        )}

        {day.tech && (
          <button
            type="button"
            onClick={() => setWord(true)}
            className="squish flex items-center gap-2.5 rounded-2xl bg-[var(--tech-bg)] px-3 py-2 text-left text-[var(--tech-ink)]"
          >
            <Still name="chip" size={34} tone="dark" className="-my-1" />
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block text-[0.7rem] opacity-70">{tr("Word of the day", "आज का शब्द")}</span>
              <span className="block truncate font-mono text-[0.92rem] font-bold text-[var(--tech-accent)]">{day.tech.term}</span>
            </span>
            <span className="label shrink-0 rounded-full bg-[var(--tech-accent)] px-2.5 py-1 text-[0.56rem] text-[var(--tech-bg)]">{tr("Explain ›", "समझाइए ›")}</span>
          </button>
        )}

        {word && day.tech && <WordSheet day={day} onClose={() => setWord(false)} />}
      </div>

      <div className="mt-auto" />

      {preview ? (
        <>
          <div className="mt-4 flex shrink-0 gap-2">
            <Button variant="ghost" className="flex-1 !px-3" onClick={onPreviewAgain}>
              ↺ {tr("Start over", "फिर से शुरू")}
            </Button>
            {day.day < TOTAL_DAYS ? (
              <ButtonLink href={`/day/${day.day + 1}?preview=1`} className="flex-1 !px-3">
                {tr(`Day ${day.day + 1} →`, `दिन ${day.day + 1} →`)}
              </ButtonLink>
            ) : (
              <ButtonLink href="/admin" className="flex-1 !px-3">
                {tr("Done", "हो गया")}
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
              ▶ {tr("Replay", "फिर से देखें")}
            </Button>
            <Button className="flex-1 !px-3" onClick={onTryAgain}>
              ↻ {tr("Try again", "फिर से करें")}
            </Button>
          </div>
          <Link href="/today" className="label mx-auto inline-flex min-h-11 shrink-0 items-center text-muted underline decoration-coral underline-offset-4">
            {tr("Back to my path", "अपने रास्ते पर वापस")}
          </Link>
        </>
      ) : (
        <>
          {seeYouTomorrow && (
            <p className="rise-in mt-4 shrink-0 rounded-2xl border-2 border-slate bg-paper px-4 py-3 text-center text-[1.05rem] leading-snug font-bold text-slate">
              {opensToday
                ? tr("See you at 7 am 👋 Your next lesson opens then.", "सुबह 7 बजे मिलते हैं 👋 तब अगला पाठ खुलेगा.")
                : tr("See you tomorrow 👋 Your next lesson opens at 7 am.", "कल मिलते हैं 👋 अगला पाठ सुबह 7 बजे खुलेगा.")}
            </p>
          )}
          {/* after Day 1, 3, 7 and 14 the button first asks for quick feedback, then moves on */}
          <Button
            className={`mt-4 shrink-0 ${day.day === TOTAL_DAYS ? "cta-nudge" : ""}`}
            onClick={() => (feedbackDue(undefined, day.day) ? setAsk(true) : router.push(nextHref))}
          >
            {day.day === TOTAL_DAYS
              ? tr("See what you learned →", "देखिए आपने क्या सीखा →")
              : canDoMore
                ? tr("Next lesson →", "अगला पाठ →")
                : tr("Back to my path", "अपने रास्ते पर वापस")}
          </Button>
          {ask && <FeedbackSheet day={day.day} onClose={() => router.push(nextHref)} />}
          <Link href="/progress" className="label mx-auto inline-flex min-h-11 shrink-0 items-center text-muted underline decoration-coral underline-offset-4">
            {tr("My street", "मेरी स्ट्रीट")}
          </Link>
        </>
      )}
    </div>
  );
}
