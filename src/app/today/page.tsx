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
import { Screen, TopBar } from "@/components/ui";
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
/** topic tabs: one row of up to 3, or two rows of 2 for four (literal classes so Tailwind keeps them) */
const COLS: Record<number, string> = { 1: "grid-cols-1", 2: "grid-cols-2", 3: "grid-cols-3", 4: "grid-cols-2" };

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

      {/* topics: pick what to learn */}
      <div className="shrink-0">
        <div className="flex items-baseline justify-between">
          <p className="label text-muted">{t("What do you want to learn?", "क्या सीखना है?")}</p>
          {status.streak.count > 0 && <p className="label text-[0.65rem] text-muted">🔥 {t(`${status.streak.count} in a row`, `लगातार ${status.streak.count}`)}</p>}
        </div>
        <div role="tablist" aria-label={t("Topics", "विषय")} className={`mt-2 grid ${COLS[topics.length] ?? "grid-cols-3"} gap-2 pb-1`}>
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
                className={`squish flex min-w-0 flex-col items-start gap-1 rounded-2xl border-2 border-slate px-2.5 py-2 text-left ${on ? "bg-slate text-beige shadow-sticker" : "bg-paper text-slate"}`}
              >
                <span aria-hidden className="text-[1.6rem] leading-none">
                  {tp.emoji}
                </span>
                <span className="leading-tight">
                  <span className="block text-[0.95rem] leading-tight font-bold">{t.hi ? tp.title.hi : tp.title.en}</span>
                  <span className={`font-mono text-[0.7rem] ${on ? "opacity-80" : "text-muted"}`}>
                    {n}/{tp.days.length} {n === tp.days.length ? "✓" : ""}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-[0.95rem] text-muted">{t.hi ? topic.line.hi : topic.line.en}</p>
        {/* the other product, one tap away; progress on both is kept */}
        <button type="button" onClick={() => setTrack(other.id)} className="mt-1 text-[0.85rem] font-bold text-slate underline underline-offset-4">
          {other.emoji} {other.id === "work" ? t("Switch to lessons for work", "काम वाले पाठ देखिए") : t("Switch to lessons for home", "घर वाले पाठ देखिए")}
        </button>
      </div>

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
                strokeOpacity={done ? 1 : 0.22}
                strokeWidth={done ? 6 : 5}
                strokeDasharray={done ? undefined : "2 10"}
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
            const circle = `relative grid h-16 w-16 place-items-center rounded-full font-mono text-[1.15rem] font-bold transition-transform ${
              done
                ? "sphere sphere-coral text-white shadow-stamp active:scale-90"
                : isNext
                  ? "target-glow border-[3px] border-coral bg-paper text-coral-ink shadow-sticker active:scale-90"
                  : "border-2 border-dashed border-slate/40 bg-paper text-slate/60"
            }`;
            return (
              <li key={d} className="absolute flex w-40 -translate-x-1/2 flex-col items-center" style={{ left: `${p.x}%`, top: p.y - 32 }}>
                {locked ? (
                  <span
                    aria-label={`${t(`Lesson ${i + 1}`, `पाठ ${i + 1}`)}: ${lesson.title}. ${state === "tomorrow" ? t("Opens tomorrow", "कल खुलेगा") : t("Locked", "अभी बंद है")}`}
                    className={circle}
                  >
                    {state === "tomorrow" ? "🌙" : "🔒"}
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
                <span className={`mt-1.5 line-clamp-2 text-center text-[0.82rem] leading-tight ${isNext ? "font-bold text-slate" : done ? "text-slate" : "text-muted"}`}>{lesson.title}</span>
              </li>
            );
          })}
        </ol>
      </section>

      {/* the end of the road */}
      <div className="mt-2 flex shrink-0 flex-col items-center gap-1 text-center">
        <span aria-hidden className={`grid h-14 w-14 place-items-center rounded-full border-2 border-dashed text-[1.6rem] ${next ? "border-line opacity-60" : "border-coral"}`}>🏆</span>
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
