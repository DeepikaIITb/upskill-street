"use client";

import { useState } from "react";
import type { SpotErrorTask } from "@/lib/course";
import { buzz } from "@/lib/haptic";
import { LockIn } from "./parts";
import { useT } from "@/lib/i18n";

/** An AI answer shown as a chat bubble, one line per row. Tap the line that's wrong. */
export function SpotError({ task, onDone }: { task: SpotErrorTask; onDone: (answer: number) => void }) {
  const t = useT();
  const [pick, setPick] = useState<number | null>(null);
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {task.question && <p className="mb-2 shrink-0 self-end rounded-2xl rounded-br-sm bg-slate px-3.5 py-2 text-[0.9rem] text-beige">{task.question}</p>}
      <div className="min-h-0 overflow-y-auto rounded-3xl rounded-tl-sm border-2 border-slate bg-paper p-2 shadow-sticker">
        <p className="label px-2 pt-1 pb-1 text-[0.6rem] text-muted">{t("AI says", "AI कहता है")}</p>
        <ol>
          {task.lines.map((l, i) => {
            const on = pick === i;
            return (
              <li key={i}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => {
                    buzz(8);
                    setPick(i);
                  }}
                  className={`squish flex min-h-11 w-full items-center gap-2.5 rounded-xl px-2 py-1.5 text-left text-[0.98rem] leading-snug transition-colors ${on ? "bg-navy text-white ring-2 ring-coral" : "text-slate"}`}
                >
                  <span aria-hidden className={`font-mono text-[0.7rem] font-bold ${on ? "text-white" : "text-muted"}`}>
                    {on ? "✕" : String(i + 1).padStart(2, "0")}
                  </span>
                  <span className={on ? "font-semibold line-through decoration-coral decoration-2" : ""}>{l}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
      <div className="h-3 shrink-0" />
      <LockIn ready={pick !== null} hint={t("👆 Tap a line first", "👆 पहले एक लाइन चुनिए")} onClick={() => pick !== null && onDone(pick)} />
    </div>
  );
}
