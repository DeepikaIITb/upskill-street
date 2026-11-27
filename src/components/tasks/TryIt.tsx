"use client";

import { useState } from "react";
import type { TryItTask } from "@/lib/course";
import { buzz } from "@/lib/haptic";
import { LockIn } from "./parts";

const FACES = ["Meh", "Bit useful", "Decent", "Good", "Wow"];

/** A prompt to copy into any AI tool, then a 1 to 5 rating. */
export function TryIt({ task, onDone }: { task: TryItTask; onDone: (rating: number) => void }) {
  const [copied, setCopied] = useState(false);
  const [rating, setRating] = useState(0);

  async function copy() {
    try {
      await navigator.clipboard.writeText(task.try_prompt);
    } catch {
      // older phones: select the text so a long-press copy works
      const el = document.getElementById("try-prompt");
      if (el) window.getSelection()?.selectAllChildren(el);
    }
    buzz();
    setCopied(true);
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="relative min-h-0 shrink overflow-y-auto rounded-3xl border-2 border-slate bg-paper p-4 shadow-sticker">
        <span className="label block text-[0.6rem] text-muted">1 · Copy this prompt</span>
        <p id="try-prompt" className="mt-1.5 font-mono text-[0.88rem] leading-relaxed text-slate">
          {task.try_prompt}
        </p>
        <button
          type="button"
          onClick={copy}
          className={`squish label mt-3 inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-slate px-4 text-[0.7rem] ${copied ? "bg-slate text-beige" : "bg-band text-navy"}`}
        >
          {copied ? "✓ Copied. Paste it in any AI tool" : "⧉ Copy prompt"}
        </button>
      </div>

      <div className="mt-4 shrink-0">
        <span className="label block text-[0.6rem] text-muted">2 · {task.rate_label ?? "How good was the answer?"}</span>
        <div className="mt-2 grid grid-cols-5 gap-2" role="radiogroup" aria-label={task.rate_label ?? "Rate the answer"}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={rating === n}
              aria-label={`${n} of 5, ${FACES[n - 1]}`}
              onClick={() => {
                buzz(8);
                setRating(n);
              }}
              className={`squish grid min-h-14 place-items-center rounded-2xl border-2 border-slate font-mono text-xl font-bold transition-transform ${n <= rating ? "bg-coral text-navy shadow-sticker" : "bg-paper text-slate"} ${rating === n ? "-translate-y-1 -rotate-3" : ""}`}
            >
              {n}
            </button>
          ))}
        </div>
        <p className="label mt-1.5 h-4 text-center text-[0.6rem] text-muted" aria-live="polite">
          {rating ? FACES[rating - 1] : "1 = meh · 5 = wow"}
        </p>
      </div>

      <LockIn ready={rating > 0} hint={copied ? "👆 Now rate it 1 to 5" : "Copy, try it, then rate it"} onClick={() => rating && onDone(rating)} />
    </div>
  );
}
