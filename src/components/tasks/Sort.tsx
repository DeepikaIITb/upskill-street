"use client";

import { useRef, useState } from "react";
import type { SortTask } from "@/lib/course";
import { buzz } from "@/lib/haptic";
import { useT } from "@/lib/i18n";

type Tag = "good" | "bad";
const THRESHOLD = 90;

/**
 * Swipe deck: drag right = good fit, left = bad fit (or tap the buttons).
 * A rubber stamp fades in as you drag, so the choice is visible before you let go.
 */
export function Sort({ task, onDone }: { task: SortTask; onDone: (answer: Tag[]) => void }) {
  const [tags, setTags] = useState<Tag[]>([]);
  const [dx, setDx] = useState(0);
  const [flying, setFlying] = useState<Tag | null>(null);
  const [touched, setTouched] = useState(false); // stop the swipe demo once they've interacted
  const start = useRef<number | null>(null);
  const t = useT();
  const labels = task.labels ?? { good: t("Good for AI", "AI के लिए सही"), bad: t("Not for AI", "AI के लिए नहीं") };
  const i = tags.length;
  const total = task.items.length;

  const commit = (t: Tag) => {
    if (flying) return;
    setTouched(true);
    buzz();
    setFlying(t);
    setDx(t === "good" ? 480 : -480);
    setTimeout(() => {
      const next = [...tags, t];
      setFlying(null);
      setDx(0);
      if (next.length === total) onDone(next);
      else setTags(next);
    }, 220);
  };

  if (i >= total) return null;
  const lean: Tag | null = dx > 20 ? "good" : dx < -20 ? "bad" : null;
  const strength = Math.min(1, Math.abs(dx) / THRESHOLD);
  const demo = i === 0 && !touched;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 items-center justify-between">
        <span className="label text-muted">
          {i + 1} / {total}
        </span>
        <button onClick={() => setTags(tags.slice(0, -1))} disabled={i === 0} className="label min-h-11 px-1 text-muted underline underline-offset-4 disabled:invisible">
          ↶ {t("Undo", "वापस")}
        </button>
      </div>

      <div className="relative mt-1 max-h-80 min-h-52 flex-1">
        {/* next cards peeking underneath */}
        {i + 2 < total && <div aria-hidden className="absolute inset-0 translate-y-4 scale-[0.9] rounded-3xl border-2 border-slate bg-band/60" />}
        {i + 1 < total && <div aria-hidden className="absolute inset-0 translate-y-2 scale-[0.95] rotate-1 rounded-3xl border-2 border-slate bg-band" />}

        <div
          key={i}
          role="group"
          aria-label={t(`Item ${i + 1} of ${total}`, `${total} में से ${i + 1}`)}
          className={`absolute inset-0 flex touch-pan-y select-none flex-col items-center justify-center rounded-3xl border-2 border-slate bg-paper px-6 text-center shadow-sticker ${start.current === null ? "transition-transform duration-200" : ""} ${dx === 0 && !flying ? (demo ? "swipe-demo" : "rise-in") : ""}`}
          style={{ transform: `translateX(${dx}px) rotate(${dx / 18}deg)` }}
          onPointerDown={(e) => {
            setTouched(true);
            start.current = e.clientX;
            (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => start.current !== null && setDx(e.clientX - start.current)}
          onPointerUp={() => {
            start.current = null;
            if (Math.abs(dx) > THRESHOLD) commit(dx > 0 ? "good" : "bad");
            else setDx(0);
          }}
          onPointerCancel={() => {
            start.current = null;
            setDx(0);
          }}
        >
          <p aria-live="polite" className="headline text-[1.7rem] leading-[1.15]">
            {task.items[i]}
          </p>
          {demo && (
            <span aria-hidden className="hand-demo absolute bottom-12 text-[2.4rem] leading-none">
              👆
            </span>
          )}

          {/* what each swipe direction means, right on the card; fades out while a stamp is showing */}
          <div
            aria-hidden
            className="absolute inset-x-4 bottom-3 flex items-center justify-between gap-2 text-[0.85rem] font-semibold text-muted transition-opacity duration-150"
            style={{ opacity: lean ? 0 : 1 }}
          >
            <span className="min-w-0 truncate">← {labels.bad}</span>
            <span className="min-w-0 truncate">{labels.good} →</span>
          </div>

          {/* rubber stamps */}
          <span
            aria-hidden
            className="absolute top-5 left-5 -rotate-12 rounded-lg border-[3px] border-good px-2.5 py-1 font-mono text-sm font-bold tracking-widest text-good uppercase"
            style={{ opacity: lean === "good" ? strength : 0 }}
          >
            {labels.good}
          </span>
          <span
            aria-hidden
            className="absolute top-5 right-5 rotate-12 rounded-lg border-[3px] border-coral-ink px-2.5 py-1 font-mono text-sm font-bold tracking-widest text-coral-ink uppercase"
            style={{ opacity: lean === "bad" ? strength : 0 }}
          >
            {labels.bad}
          </span>
        </div>
      </div>

      <div className="mt-auto grid shrink-0 grid-cols-2 gap-3 pt-5">
        <button onClick={() => commit("bad")} className="squish min-h-14 rounded-2xl border-2 border-slate bg-coral px-2 text-[1.2rem] leading-tight font-bold text-navy shadow-sticker">
          ← {labels.bad}
        </button>
        <button onClick={() => commit("good")} className="squish min-h-14 rounded-2xl border-2 border-slate bg-slate px-2 text-[1.2rem] leading-tight font-bold text-beige shadow-sticker">
          {labels.good} →
        </button>
      </div>
    </div>
  );
}
