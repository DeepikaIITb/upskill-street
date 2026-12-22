"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { FizzSays } from "@/components/Fizz";
import { LangSheet } from "@/components/Lang";
import { FeedbackSheet } from "@/components/FeedbackSheet";
import { Mission } from "@/components/Mission";
import { Stage } from "@/components/Model";
import { Pointer } from "@/components/Pointer";
import { ButtonLink, Screen, TopBar } from "@/components/ui";
import { getDay, TOTAL_DAYS } from "@/lib/course";
import { learningIndex } from "@/lib/schedule";
import { currentTopic, feedbackDue, lessonState, nextIn, setTopic, setTrack, trackOf } from "@/lib/progress";
import { TOPICS, topicsFor, TRACKS, type TopicId } from "@/lib/topics";
import { useStore } from "@/lib/useStore";
import { useT } from "@/lib/i18n";
import { useVoiceLang } from "@/lib/voice";

/** the path winds left and right like a road (offsets in % of the column width) */
const WIGGLE = [0, 20, 28, 20, 0, -20, -28, -20];
const ROW = 118; // px per lesson on the path

/**
 * Home: pick a topic, then follow its path. One new lesson opens each day; the hand points at the next one.
 */
export default function Home() {
  const router = useRouter();
  const snap = useStore();
  const t = useT();
  const [chosenLang] = useVoiceLang();
  const [fbClosed, setFbClosed] = useState(false);
  const nextRef = useRef<HTMLAnchorElement>(null);
  const topicId: TopicId = snap ? currentTopic(snap.store) : "ai";
  const ready = !!snap;

  useEffect(() => {
    if (snap && !snap.store.profile) router.replace("/");
  }, [snap, router]);

  // bring the next lesson into view when the path (or topic) changes
  useEffect(() => {
    nextRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [topicId, ready]);

  if (!snap?.store.profile) return <Screen>{null}</Screen>;

  const { store, status } = snap;
  const name = store.profile!.firstName;
  const track = trackOf(store);
  const topics = topicsFor(track);
  const other = TRACKS.find((x) => x.id !== track)!;
  const topic = TOPICS.find((x) => x.id === topicId) ?? topics[0];
  const next = nextIn(topic.id, store);
  const nextReady = next !== null && lessonState(next, store) === "open";
  const doneIn = (days: number[]) => days.filter((d) => store.done[d]).length;
  const aiFinished = status.completedCount >= TOTAL_DAYS;

  // a lesson finished today whose mission isn't ticked yet: keep it in view
  const todays = Object.values(store.done)
    .filter((r) => r.on === learningIndex() && !store.missions[r.day] && getDay(r.day)?.target)
    .map((r) => r.day);
  const missionDay = todays.length ? todays[todays.length - 1] : null;

  const fizz = next && !nextReady
    ? t(`Today's lesson is done, ${name}. See you tomorrow! The next one opens at 7 am.`, `आज का पाठ हो गया, ${name}. कल मिलते हैं! अगला पाठ सुबह 7 बजे खुलेगा.`)
    : next
    ? store.done[topic.days[0]]
      ? t(`Welcome back, ${name}. Pick up where you left off.`, `फिर से स्वागत है, ${name}. जहाँ छोड़ा था, वहीं से शुरू कीजिए.`)
      : t(`Hi ${name}! Tap the first circle to begin.`, `नमस्ते ${name}! शुरू करने के लिए पहले गोले पर टैप कीजिए.`)
    : t("This whole path is done. Try another topic above!", "ये पूरा रास्ता हो गया. ऊपर से कोई और विषय चुनिए!");

  const stage = (
    <Stage
      model="coin"
      kicker={t("Your streak", "लगातार दिन")}
      title={t(`${status.streak.count} ${status.streak.count === 1 ? "day" : "days"} in a row.`, `लगातार ${status.streak.count} दिन.`)}
      note={t("One lesson a day. Just keep going.", "रोज़ एक पाठ. बस चलते रहिए.")}
    />
  );

  const TOP = 70; // room for the "Start" bubble above the first circle
  const height = topic.days.length * ROW + TOP;
  const pts = topic.days.map((_, i) => ({ x: 50 + WIGGLE[i % WIGGLE.length], y: i * ROW + TOP }));

  return (
    <Screen stage={stage}>
      <TopBar
        right={
          <Link href="/progress" className="label inline-flex min-h-11 items-center px-1 whitespace-nowrap text-muted max-[420px]:px-0 max-[420px]:tracking-[0.1em]! underline decoration-coral underline-offset-4">
            {t("My street", "मेरी स्ट्रीट")}
          </Link>
        }
      />

      {/* hero card: hello, how far along this path, and one big button to carry on */}
      <section className="rise-in relative shrink-0 overflow-hidden rounded-[1.75rem] bg-paper px-5 pt-4 pb-5 shadow-soft">
        <div aria-hidden className="pointer-events-none absolute -top-12 -right-12 h-40 w-40 rounded-full bg-coral/25 blur-2xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-16 -left-10 h-36 w-36 rounded-full bg-band/30 blur-2xl" />
        <div className="relative flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[0.95rem] text-muted">{t(`Hi ${name} 👋`, `नमस्ते ${name} 👋`)}</p>
            <h1 className="headline mt-1 text-[1.75rem] text-slate">
              <span aria-hidden className="mr-1.5 not-italic">{topic.emoji}</span>
              {t.hi ? topic.title.hi : topic.title.en}
            </h1>
            <p className="mt-1 text-[0.92rem] leading-snug text-muted">{t.hi ? topic.line.hi : topic.line.en}</p>
          </div>
          <Ring done={doneIn(topic.days)} total={topic.days.length} label={t("lessons done", "पाठ पूरे")} />
        </div>
        <div className="relative mt-3 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-beige/70 px-3 py-1 text-[0.82rem] font-bold text-slate">
            🔥 {t(`${status.streak.count} ${status.streak.count === 1 ? "day" : "days"} in a row`, `लगातार ${status.streak.count} दिन`)}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-beige/70 px-3 py-1 text-[0.82rem] font-bold text-slate">
            ⏱ {t("5 min a day", "रोज़ 5 मिनट")}
          </span>
        </div>
        {next !== null && nextReady && (
          <ButtonLink href={`/day/${next}`} className="relative mt-4 min-h-13 text-lg">
            {store.done[topic.days[0]] ? t("Continue", "आगे बढ़िए") : t("Start lesson 1", "पहला पाठ शुरू करें")} →
          </ButtonLink>
        )}
        {next !== null && !nextReady && (
          <p className="relative mt-4 rounded-2xl bg-beige/70 px-4 py-3 text-center text-[0.95rem] font-bold text-slate">
            🌙 {t("Today's lesson is done. The next one opens at 7 am.", "आज का पाठ हो गया. अगला सुबह 7 बजे खुलेगा.")}
          </p>
        )}
      </section>

      {/* topics on this track: a row of pills, like the course switcher in most learning apps */}
      {topics.length > 1 && (
        <div role="tablist" aria-label={t("Topics", "विषय")} className="no-scrollbar -mx-6 mt-4 flex shrink-0 gap-2 overflow-x-auto px-6 pb-1">
          {topics.map((tp) => {
            const on = tp.id === topic.id;
            const n = doneIn(tp.days);
            return (
              <button
                key={tp.id}
                role="tab"
                aria-selected={on}
                type="button"
                onClick={() => setTopic(tp.id)}
                className={`squish inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full px-4 py-2 text-[0.92rem] font-bold whitespace-nowrap transition-colors ${on ? "bg-slate text-beige shadow-soft" : "bg-paper/70 text-slate ring-1 ring-line"}`}
              >
                <span aria-hidden className="text-[1.15rem] leading-none">{tp.emoji}</span>
                {t.hi ? tp.title.hi : tp.title.en}
                <span className={`font-mono text-[0.7rem] font-normal ${on ? "opacity-75" : "text-muted"}`}>
                  {n === tp.days.length ? "✓" : `${n}/${tp.days.length}`}
                </span>
              </button>
            );
          })}
        </div>
      )}
      {/* the other product, one tap away; progress on both is kept */}
      <button type="button" onClick={() => setTrack(other.id)} className="mt-2 self-start text-[0.85rem] font-bold text-muted underline decoration-line underline-offset-4">
        {other.emoji} {other.id === "work" ? t("Switch to lessons for work", "काम वाले पाठ देखिए") : t("Switch to lessons for home", "घर वाले पाठ देखिए")} →
      </button>

      {missionDay && (
        <Mission day={getDay(missionDay, t.lang)!} compact className="rise-in mt-3 shrink-0" />
      )}

      {/* the path */}
      <section aria-label={t(`${topic.title.en}: lessons`, `${topic.title.hi}: पाठ`)} className="relative mt-4 shrink-0" style={{ height }}>
        <svg aria-hidden className="absolute inset-0 h-full w-full" viewBox={`0 0 100 ${height}`} preserveAspectRatio="none">
          {pts.slice(1).map((p, i) => {
            const a = pts[i];
            const done = !!store.done[topic.days[i]];
            return (
              <path
                key={i}
                d={`M ${a.x} ${a.y} C ${a.x} ${a.y + ROW / 2}, ${p.x} ${p.y - ROW / 2}, ${p.x} ${p.y}`}
                fill="none"
                stroke={done ? "var(--path)" : "currentColor"}
                strokeOpacity={done ? 1 : 0.14}
                strokeWidth={10}
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
                className="text-slate"
              />
            );
          })}
        </svg>

        <ol>
          {topic.days.map((d, i) => {
            const lesson = getDay(d, t.lang);
            if (!lesson) return null;
            const done = !!store.done[d];
            const state = lessonState(d, store);
            const locked = state === "tomorrow" || state === "later";
            const isNext = d === next && !locked;
            const p = pts[i];
            const circle = `node relative grid h-[4.5rem] w-[4.5rem] place-items-center rounded-full text-[1.35rem] font-bold transition-transform ${
              done
                ? "node-done bg-coral text-white active:translate-y-1"
                : isNext
                  ? "node-next bg-coral text-white active:translate-y-1"
                  : locked
                    ? "node-locked bg-paper text-muted"
                    : "node-open bg-paper text-coral-ink active:translate-y-1"
            }`;
            return (
              <li key={d} className="absolute flex w-40 -translate-x-1/2 flex-col items-center" style={{ left: `${p.x}%`, top: p.y - 36 }}>
                {locked ? (
                  <span
                    aria-label={`${t(`Lesson ${i + 1}`, `पाठ ${i + 1}`)}: ${lesson.title}. ${state === "tomorrow" ? t("Opens tomorrow", "कल खुलेगा") : t("Locked", "अभी बंद है")}`}
                    className={circle}
                  >
                    {state === "tomorrow" ? "🌙" : <LockIcon />}
                  </span>
                ) : (
                <Link
                  ref={isNext ? nextRef : undefined}
                  href={`/day/${d}`}
                  aria-label={`${t(`Lesson ${i + 1}`, `पाठ ${i + 1}`)}: ${lesson.title}. ${done ? t("Done", "पूरा") : t("Start here", "यहाँ से शुरू")}`}
                  className={circle}
                >
                  {done ? "✓" : "▶"}
                  {/* beside the circle (not below it), so the lesson's name stays readable */}
                  {isNext && <Pointer className={p.x > 50 ? "top-[0.4rem] right-[3.9rem] rotate-[70deg]" : "top-[0.4rem] left-[3.9rem] -rotate-[70deg]"} flip={p.x > 50} />}
                </Link>
                )}
                {state === "tomorrow" && (
                  <span className="label mt-1 rounded-full bg-slate px-2 py-0.5 text-[0.58rem] text-beige">{t("Opens tomorrow", "कल खुलेगा")}</span>
                )}
                {/* only the first lesson has room above it for a label; further down, the label would cover the lesson before, so the hand alone points */}
                {isNext && i === 0 && (
                  <span aria-hidden className="pop-in absolute -top-[2.6rem] rounded-xl bg-slate px-3 py-1.5 text-[0.95rem] font-bold whitespace-nowrap text-beige shadow-stamp">
                    {t("Start", "शुरू करें")}
                    <span className="absolute -bottom-1 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rotate-45 bg-slate" />
                  </span>
                )}
                <span className={`mt-2.5 line-clamp-2 text-center text-[0.82rem] leading-tight ${isNext ? "rounded-xl bg-paper px-2.5 py-1 font-bold text-slate shadow-soft" : done ? "text-slate" : "text-muted"}`}>{lesson.title}</span>
              </li>
            );
          })}
        </ol>
      </section>

      {/* the end of the road */}
      <div className="mt-2 flex shrink-0 flex-col items-center gap-1 text-center">
        <span aria-hidden className={`node grid h-16 w-16 place-items-center rounded-full text-[1.7rem] ${next ? "node-locked bg-paper opacity-80" : "node-done bg-coral"}`}>🏆</span>
        {topic.id === "ai" && aiFinished ? (
          <Link href="/done" className="label min-h-11 text-coral-deep underline underline-offset-4">
            {t("See what I learned", "देखिए मैंने क्या सीखा")}
          </Link>
        ) : (
          <span className="label text-[0.65rem] text-muted">{t("End of this path", "रास्ते का आख़िरी पड़ाव")}</span>
        )}
      </div>

      <FizzSays className="mt-4" width={96} mood={next ? "idle" : "happy"}>
        {fizz}
      </FizzSays>

      <LangSheet />
      {chosenLang && !fbClosed && feedbackDue(store) && <FeedbackSheet day={feedbackDue(store)!} onClose={() => setFbClosed(true)} />}
    </Screen>
  );
}

/** progress ring for the hero card: lessons done out of the path */
function Ring({ done, total, label }: { done: number; total: number; label: string }) {
  const r = 26;
  const c = 2 * Math.PI * r;
  const frac = total ? done / total : 0;
  return (
    <div className="relative grid h-[4.25rem] w-[4.25rem] shrink-0 place-items-center" role="img" aria-label={`${done}/${total} ${label}`}>
      <svg aria-hidden viewBox="0 0 64 64" className="absolute inset-0 -rotate-90">
        <circle cx="32" cy="32" r={r} fill="none" stroke="var(--line)" strokeWidth="7" />
        <circle cx="32" cy="32" r={r} fill="none" stroke="var(--path)" strokeWidth="7" strokeLinecap="round" strokeDasharray={`${c * frac} ${c}`} />
      </svg>
      <span aria-hidden className="font-mono text-[0.95rem] leading-none font-bold text-slate">
        {done}
        <span className="text-[0.7rem] text-muted">/{total}</span>
      </span>
    </div>
  );
}

function LockIcon() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <rect x="5" y="11" width="14" height="10" rx="2.5" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  );
}
