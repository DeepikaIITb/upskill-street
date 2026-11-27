"use client";

import { useState } from "react";
import type { PickPromptTask, PollTask } from "@/lib/course";
import { buzz } from "@/lib/haptic";
import { Choice, LockIn } from "./parts";
import { useT } from "@/lib/i18n";

/** Two prompts side by side (stacked on phones); pick the stronger one. */
export function PickPrompt({ task, onDone }: { task: PickPromptTask; onDone: (answer: number) => void }) {
  const t = useT();
  const [pick, setPick] = useState<number | null>(null);
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex min-h-0 flex-col gap-3 overflow-y-auto pb-1">
        {task.options.map((o, i) => (
          <div key={i} className="relative">
            <span className="label mb-1 block text-[0.6rem] text-muted">{t("Prompt", "प्रॉम्प्ट")} {"AB"[i] ?? i + 1}</span>
            <Choice
              index={i}
              mono
              selected={pick === i}
              onClick={() => {
                buzz(8);
                setPick(i);
              }}
            >
              {o}
            </Choice>
          </div>
        ))}
      </div>
      <LockIn ready={pick !== null} hint={t("👆 Tap a prompt first", "👆 पहले एक प्रॉम्प्ट चुनिए")} onClick={() => pick !== null && onDone(pick)} />
    </div>
  );
}

/** Single choice, no right answer. */
export function Poll({ task, onDone }: { task: PollTask; onDone: (answer: number) => void }) {
  const t = useT();
  const [pick, setPick] = useState<number | null>(null);
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex min-h-0 flex-col gap-2.5 overflow-y-auto pb-1">
        {task.options.map((o, i) => (
          <Choice
            key={i}
            index={i}
            selected={pick === i}
            onClick={() => {
              buzz(8);
              setPick(i);
            }}
          >
            {o}
          </Choice>
        ))}
      </div>
      <div className="h-3 shrink-0" />
      <LockIn ready={pick !== null} hint={t("👆 Tap one first", "👆 पहले एक चुनिए")} onClick={() => pick !== null && onDone(pick)}>
        {t("That's me ✓", "ये मैं हूँ ✓")}
      </LockIn>
    </div>
  );
}
