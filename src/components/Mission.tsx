"use client";

import { useEffect, useState } from "react";
import { Confetti } from "@/components/Confetti";
import type { Day } from "@/lib/course";
import { buzz } from "@/lib/haptic";
import { load, setMission } from "@/lib/progress";
import { Still } from "./Model";
import { useT } from "@/lib/i18n";

function useMissionDone(day: number) {
  const [done, setDone] = useState(false);
  useEffect(() => {
    const read = () => setDone(!!load().missions[day]);
    read();
    window.addEventListener("us:change", read);
    return () => window.removeEventListener("us:change", read);
  }, [day]);
  return done;
}

/**
 * The day's tiny real-world mission: three short steps you can do in a couple of minutes,
 * with a big "I did it" tick. Ticks stay on this phone.
 * `compact` starts folded (used on the result screen, where space is tight).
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
      className={`relative shrink-0 overflow-hidden rounded-3xl border-2 border-slate shadow-sticker transition-colors ${done ? "bg-band text-navy" : "bg-paper text-slate"} ${className}`}
    >
      {cheer && <Confetti />}
      {/* folded-corner stripe */}
      <span aria-hidden className="absolute -top-6 -right-6 h-14 w-14 rotate-45 bg-coral" />

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center gap-3 px-4 pt-3.5 pb-3 text-left"
      >
        {done ? (
          <span aria-hidden className="sphere sphere-navy grid h-11 w-11 shrink-0 place-items-center text-[1.35rem]">
            <span className="tick-pop text-white">✓</span>
          </span>
        ) : (
          <Still name="target" size={48} className="-my-1 -ml-1" />
        )}
        <span className="min-w-0 flex-1">
          <span className={`label block text-[0.6rem] ${done ? "text-navy/80" : "text-coral-deep"}`}>
            {done ? tr("Mission done", "मिशन पूरा") : tr("Today's mission", "आज का मिशन")} · {t.minutes} {tr("min", "मिनट")}
          </span>
          <span className={`block font-serif text-[1.15rem] leading-tight font-bold italic ${done ? "line-through decoration-2 decoration-coral" : ""}`}>{t.title}</span>
        </span>
        <svg aria-hidden viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 transition-transform ${open ? "rotate-180" : ""}`}>
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>

      {open && (
        <div className="rise-in px-4 pb-4">
          <ol className="flex flex-col gap-2">
            {t.steps.map((s, i) => (
              <li key={i} className="flex items-start gap-2.5 text-[0.95rem] leading-snug">
                <span aria-hidden className="grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 border-slate bg-beige font-mono text-[0.7rem] font-bold text-slate">
                  {i + 1}
                </span>
                <span className="pt-0.5">{s}</span>
              </li>
            ))}
          </ol>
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
