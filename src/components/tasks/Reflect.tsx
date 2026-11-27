"use client";

import { useState } from "react";
import type { ReflectTask } from "@/lib/course";
import { LockIn } from "./parts";
import { useT } from "@/lib/i18n";

const MAX = 280;

/** One-line text answer. If the task gives a weak prompt, show it crossed out above the box. */
export function Reflect({ task, onDone }: { task: ReflectTask; onDone: (answer: string) => void }) {
  const t = useT();
  const [text, setText] = useState("");
  const ok = text.trim().length >= 3;
  return (
    <form
      className="flex min-h-0 flex-1 flex-col"
      onSubmit={(e) => {
        e.preventDefault();
        if (ok) onDone(text.trim());
      }}
    >
      {task.given && (
        <div className="mb-3 shrink-0 -rotate-1 self-start rounded-xl border-2 border-dashed border-slate/60 bg-paper px-4 py-2">
          <span className="label block text-[0.6rem] text-muted">{t("Weak prompt", "कमज़ोर प्रॉम्प्ट")}</span>
          <span className="font-mono text-[0.95rem] text-slate line-through decoration-coral decoration-2">{task.given}</span>
        </div>
      )}
      <label className="flex min-h-0 flex-1 flex-col">
        <span className="label mb-1 text-[0.6rem] text-muted">{task.given ? t("Your better version", "आपका बेहतर वर्ज़न") : t("Your line", "आपकी लाइन")}</span>
        <textarea
          value={text}
          maxLength={MAX}
          onChange={(e) => setText(e.target.value)}
          placeholder={task.placeholder}
          className="max-h-44 min-h-28 flex-1 resize-none rounded-2xl border-2 border-slate bg-paper p-4 text-[1.05rem] leading-snug text-slate shadow-sticker placeholder:text-muted focus:outline-none focus:ring-4 focus:ring-coral/40"
        />
      </label>
      <p className="label mt-2 shrink-0 text-right text-[0.6rem] text-muted" aria-live="polite">
        {text.length}/{MAX} · {t("anonymous", "बिना नाम के")}
      </p>
      <LockIn ready={ok} hint={t("✍️ Type a line first", "✍️ पहले एक लाइन लिखिए")} onClick={() => ok && onDone(text.trim())}>
        {t("Share it ✓", "शेयर करें ✓")}
      </LockIn>
    </form>
  );
}
