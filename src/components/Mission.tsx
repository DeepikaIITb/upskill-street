"use client";

import { useEffect, useState } from "react";
import { Confetti } from "@/components/Confetti";
import type { Day } from "@/lib/course";
import { buzz } from "@/lib/haptic";
import { useT } from "@/lib/i18n";
import { load, setMission } from "@/lib/progress";
import { Still } from "./Model";
import { Accent, Button } from "./ui";

export function useMissionDone(day: number) {
  const [done, setDone] = useState(false);
  useEffect(() => {
    const read = () => setDone(!!load().missions[day]);
    read();
    window.addEventListener("us:change", read);
    return () => window.removeEventListener("us:change", read);
  }, [day]);
  return done;
}

/** "⭐ Don't skip this" strip across the top of an unfinished mission, so it never reads as optional small print */
function MustDo({ minutes }: { minutes: number }) {
  const tr = useT();
  return (
    <div className="flex items-center justify-between gap-2 bg-coral px-4 py-1.5 text-white">
      <span className="label text-[0.62rem] font-bold">⭐ {tr("Don't skip this", "इसे मत छोड़िए")}</span>
      <span className="label text-[0.62rem]">{tr(`only ${minutes} min`, `बस ${minutes} मिनट`)}</span>
    </div>
  );
}

/** copies the mission's prompt, so she can paste it straight into ChatGPT, Gemini or Meta AI */
function CopyPrompt({ text }: { text: string }) {
  const tr = useT();
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const el = document.createElement("textarea");
      el.value = text;
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      el.remove();
    }
    buzz(12);
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };
  return (
    <div className="mt-3 rounded-2xl border-2 border-slate/30 bg-white/70 p-3">
      <p className="font-mono text-[0.9rem] leading-snug text-slate">{text}</p>
      <button type="button" onClick={copy} className="squish mt-2 flex min-h-11 w-full items-center justify-center gap-2 rounded-full border-2 border-slate bg-paper text-[1rem] font-bold text-slate">
        {copied ? tr("Copied ✓ Now paste it in the AI app", "कॉपी हो गया ✓ अब AI app में पेस्ट कीजिए") : tr("📋 Copy this prompt", "📋 ये प्रॉम्प्ट कॉपी कीजिए")}
      </button>
    </div>
  );
}

function Steps({ steps, big = false }: { steps: string[]; big?: boolean }) {
  return (
    <ol className={`flex flex-col ${big ? "gap-3" : "gap-2"}`}>
      {steps.map((s, i) => (
        <li key={i} className={`flex items-start gap-2.5 leading-snug ${big ? "text-[1.08rem]" : "text-[0.95rem]"}`}>
          <span
            aria-hidden
            className={`grid shrink-0 place-items-center rounded-full border-2 border-slate font-mono font-bold ${big ? "h-8 w-8 bg-coral text-[0.85rem] text-white" : "h-6 w-6 bg-beige text-[0.7rem] text-slate"}`}
          >
            {i + 1}
          </span>
          <span className={big ? "pt-1" : "pt-0.5"}>{s}</span>
        </li>
      ))}
    </ol>
  );
}

/**
 * The day's tiny real-world mission: three short steps you can do in a couple of minutes,
 * with a big "I did it" tick. Ticks stay on this phone. Until it's done it glows, so it isn't skipped.
 * `compact` starts folded.
 */
export function Mission({ day, compact = false, readOnly = false, className = "" }: { day: Day; compact?: boolean; readOnly?: boolean; className?: string }) {
  const done = useMissionDone(day.day);
  const tr = useT();
  const [open, setOpen] = useState(!compact);
  const [cheer, setCheer] = useState(false);
  const t = day.target;
  if (!t) return null;

  const toggle = () => {
    const next = !done;
    setMission(day.day, next);
    if (next) {
      buzz(20);
      setCheer(true);
      setTimeout(() => setCheer(false), 2600);
    }
  };

  return (
    <section
      aria-label={`${tr("Today's mission", "आज का मिशन")}: ${t.title}`}
      className={`relative shrink-0 overflow-hidden rounded-3xl shadow-sticker transition-colors ${done ? "border-2 border-slate bg-band text-navy" : "mission-glow border-[3px] border-coral bg-paper text-slate"} ${className}`}
    >
      {cheer && <Confetti />}
      {!done && <MustDo minutes={t.minutes} />}

      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-center gap-3 px-4 pt-3 pb-3 text-left">
        {done ? (
          <span aria-hidden className="sphere sphere-navy grid h-11 w-11 shrink-0 place-items-center text-[1.35rem]">
            <span className="tick-pop text-white">✓</span>
          </span>
        ) : (
          <Still name="target" size={52} className="-my-1 -ml-1" />
        )}
        <span className="min-w-0 flex-1">
          <span className={`label block text-[0.6rem] ${done ? "text-navy/80" : "text-coral-deep"}`}>
            {done ? tr("Mission done", "मिशन पूरा") : tr("Today's mission", "आज का मिशन")}
          </span>
          <span className={`block font-serif text-[1.2rem] leading-tight font-bold italic ${done ? "line-through decoration-coral decoration-2" : ""}`}>{t.title}</span>
        </span>
        <svg aria-hidden viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 transition-transform ${open ? "rotate-180" : ""}`}>
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>

      {open && (
        <div className="rise-in px-4 pb-4">
          <Steps steps={t.steps} />
          {t.copy && !done && <CopyPrompt text={t.copy} />}
          <p className={`mt-3 text-[0.85rem] ${done ? "text-navy/80" : "text-muted"}`}>
            <span className="label text-[0.58rem]">{tr("Done when: ", "पूरा तब: ")}</span>
            {t.done_when}
          </p>
          {!readOnly && (
            <button
              type="button"
              onClick={toggle}
              aria-pressed={done}
              className={`squish mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-full border-2 border-slate text-[1.05rem] font-bold ${done ? "bg-paper text-slate" : "btn-3d bg-coral text-white"}`}
            >
              {done ? tr("Undo", "वापस लें") : tr("I did it ✓", "मैंने कर लिया ✓")}
            </button>
          )}
        </div>
      )}
    </section>
  );
}

/**
 * Its own screen, straight after the task and before the result: the mission comes first,
 * then the summary. "I did it" or "later", and only then "See my result".
 * In admin preview nothing is saved.
 */
export function MissionStep({ day, onNext, preview = false }: { day: Day; onNext: () => void; preview?: boolean }) {
  const saved = useMissionDone(day.day);
  const tr = useT();
  const [did, setDid] = useState(false);
  const [cheer, setCheer] = useState(false);
  const t = day.target;
  if (!t) return null;
  const done = saved || did;

  const mark = () => {
    if (!preview) setMission(day.day, true);
    setDid(true);
    buzz(20);
    setCheer(true);
    setTimeout(() => setCheer(false), 2600);
  };

  return (
    <div className="rise-in mt-1 flex min-h-0 flex-1 flex-col">
      {cheer && <Confetti />}
      <p className="label shrink-0 text-coral-deep">{tr("Before your result", "नतीजे से पहले")}</p>
      <h1 className="headline mt-1 shrink-0 text-[2.1rem] leading-[1.05] text-slate">
        {tr.hi ? (
          <>
            आज का <Accent>मिशन.</Accent>
          </>
        ) : (
          <>
            Today&apos;s <Accent>mission.</Accent>
          </>
        )}
      </h1>
      <p className="mt-1.5 shrink-0 text-[1rem] text-muted">
        {tr("One tiny step in real life. That's where the learning sticks.", "असल ज़िंदगी में एक छोटा सा क़दम. सीखा हुआ ऐसे ही याद रहता है.")}
      </p>

      <section
        aria-label={`${tr("Today's mission", "आज का मिशन")}: ${t.title}`}
        className={`relative mt-4 shrink-0 overflow-hidden rounded-3xl shadow-sticker ${done ? "border-2 border-slate bg-band text-navy" : "mission-glow border-[3px] border-coral bg-paper text-slate"}`}
      >
        {!done && <MustDo minutes={t.minutes} />}
        <div className="flex items-center gap-3 px-4 pt-4">
          {done ? (
            <span aria-hidden className="sphere sphere-navy grid h-14 w-14 shrink-0 place-items-center text-[1.6rem]">
              <span className="tick-pop text-white">✓</span>
            </span>
          ) : (
            <Still name="target" size={68} className="-my-2 -ml-1" />
          )}
          <h2 className={`font-serif text-[1.5rem] leading-tight font-bold italic ${done ? "line-through decoration-coral decoration-2" : ""}`}>{t.title}</h2>
        </div>
        <div className="px-4 pt-4 pb-4">
          <Steps steps={t.steps} big />
          {t.copy && !done && <CopyPrompt text={t.copy} />}
          <p className={`mt-4 text-[0.92rem] ${done ? "text-navy/80" : "text-muted"}`}>
            <span className="label text-[0.6rem]">{tr("Done when: ", "पूरा तब: ")}</span>
            {t.done_when}
          </p>
        </div>
      </section>

      <div className="mt-auto flex shrink-0 flex-col gap-2 pt-5">
        {done ? (
          <>
            <p className="stamp-in self-center text-[1rem] font-bold text-good">{tr("Mission done. Proud of you!", "मिशन पूरा. शाबाश!")}</p>
            <Button className="cta-nudge" onClick={onNext}>
              {tr("See my result →", "मेरा नतीजा देखें →")}
            </Button>
          </>
        ) : (
          <>
            <Button onClick={mark}>{tr("I did it ✓", "मैंने कर लिया ✓")}</Button>
            <Button variant="ghost" onClick={onNext}>
              {tr("I'll do it later · see my result →", "बाद में · नतीजा देखें →")}
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
