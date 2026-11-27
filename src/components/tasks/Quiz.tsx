"use client";

import { useState } from "react";
import type { QuizTask } from "@/lib/course";
import { buzz } from "@/lib/haptic";
import { Choice } from "./parts";
import { useT } from "@/lib/i18n";

const REVEAL_MS = 1100;

/** One question at a time. Tap an answer, see right/wrong instantly, then the next one slides in. */
export function Quiz({ task, onDone }: { task: QuizTask; onDone: (answers: number[]) => void }) {
  const t = useT();
  const [answers, setAnswers] = useState<number[]>([]);
  const [picked, setPicked] = useState<number | null>(null);
  const i = answers.length;
  const total = task.questions.length;
  const q = task.questions[i];
  if (!q) return null;

  function choose(o: number) {
    if (picked !== null) return;
    setPicked(o);
    buzz(o === q.answer ? 12 : 40);
    setTimeout(() => {
      const next = [...answers, o];
      setPicked(null);
      if (next.length === total) onDone(next);
      else setAnswers(next);
    }, REVEAL_MS);
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* progress: one segment per question */}
      <div className="flex shrink-0 gap-1.5" aria-hidden>
        {task.questions.map((qq, k) => {
          const a = k < i ? answers[k] : k === i ? picked : null;
          const done = a !== null && a !== undefined;
          return <span key={k} className={`h-2 flex-1 rounded-full border-2 border-slate ${done ? (a === qq.answer ? "bg-slate" : "bg-coral") : "bg-paper"}`} />;
        })}
      </div>

      <div key={i} className="rise-in mt-4 flex min-h-0 flex-1 flex-col">
        <p className="label text-[0.65rem] text-muted">
          {t(`Question ${i + 1} of ${total}`, `सवाल ${i + 1} / ${total}`)}
        </p>
        <h2 className="headline mt-1 text-[1.45rem] text-slate">{q.q}</h2>
        <div className="mt-4 flex flex-col gap-2.5" aria-live="polite">
          {q.options.map((o, k) => (
            <Choice
              key={k}
              index={k}
              selected={picked === k}
              disabled={picked !== null}
              state={picked === null ? undefined : k === q.answer ? "right" : k === picked ? "wrong" : "dim"}
              onClick={() => choose(k)}
            >
              {o}
            </Choice>
          ))}
        </div>
        {picked !== null && (
          <p className="stamp-in label mt-4 self-center text-[0.75rem] text-coral-deep" role="status">
            {picked === q.answer ? t("Yes! ✓", "बिल्कुल सही! ✓") : t("Not quite. That one ✓", "नहीं. सही वाला ये है ✓")}
          </p>
        )}
      </div>
    </div>
  );
}
