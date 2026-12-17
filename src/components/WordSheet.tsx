"use client";

import { useEffect, useRef, useState } from "react";
import { getDay, type Day } from "@/lib/course";
import { lessonPos } from "@/lib/topics";
import { useT } from "@/lib/i18n";
import { clipUrl, loadVoice, techKey, techScript, useVoiceLang, type Clip } from "@/lib/voice";

/**
 * Word of the day, explained in full: the word, what it means in simple words, the longer
 * explanation and the little example, in the learner's language.
 * ▶ Listen plays Fizz explaining it, in the chosen language.
 */
export function WordSheet({ day, onClose }: { day: Day; onClose: () => void }) {
  const t = day.tech!; // shown (may be Hindi)
  const en = getDay(day.day)?.tech; // English: what the recording was made from
  const tx = useT();
  const [lang] = useVoiceLang();
  const l = lang ?? "en";
  const key = techKey(day.day, day.cards.length);
  const [clip, setClip] = useState<Clip | null>(null);
  const [playing, setPlaying] = useState(false);
  const audio = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    let live = true;
    setClip(null);
    loadVoice(l).then((m) => {
      const c = m?.clips[key];
      if (live) setClip(c && en && c.text === techScript(en) ? c : null); // stale recording: no Listen button
    });
    return () => {
      live = false;
    };
  }, [l, key, en]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      audio.current?.pause();
    };
  }, [onClose]);

  const listen = () => {
    if (playing) {
      audio.current?.pause();
      return;
    }
    const a = audio.current ?? new Audio();
    audio.current = a;
    a.src = clipUrl(l, key);
    a.onplaying = () => setPlaying(true);
    a.onpause = a.onended = () => setPlaying(false);
    a.play().catch(() => setPlaying(false));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" role="dialog" aria-modal="true" aria-labelledby="word-title">
      <button aria-label="Close" className="fade-in absolute inset-0 bg-navy/45" onClick={onClose} />
      <div className="sheet relative max-h-[88dvh] w-full max-w-md overflow-y-auto rounded-t-3xl border-t-2 border-slate bg-[var(--tech-bg)] px-6 pt-3 pb-7 text-[var(--tech-ink)]">
        <div aria-hidden className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-[var(--tech-ink)]/25" />
        <p className="label text-[0.62rem] text-[var(--tech-ink)]/70">⚙ {tx(`Word of the day · Lesson ${lessonPos(day.day).pos}`, `आज का शब्द · पाठ ${lessonPos(day.day).pos}`)}</p>
        <h2 id="word-title" className="mt-1 font-mono text-[2rem] leading-tight font-bold text-[var(--tech-accent)]">
          {t.term}
        </h2>
        <p className="font-serif text-[1.1rem] italic opacity-90">= {t.full}</p>

        <p lang={l} className="mt-4 text-[1.05rem] leading-relaxed">
          {t.body}
        </p>
        {t.example && (
          <pre className="mt-4 overflow-x-auto rounded-xl border border-[var(--tech-ink)]/25 bg-black/30 px-3 py-2.5 font-mono text-[0.78rem] leading-[1.45] whitespace-pre">{t.example}</pre>
        )}

        <div className="mt-5 flex gap-2.5">
          {clip && (
            <button
              type="button"
              onClick={listen}
              className="squish btn-3d flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full border-2 border-[var(--tech-ink)] bg-coral font-bold text-white"
            >
              {playing ? "❚❚ Stop" : l === "hi" ? "▶ सुनिए" : "▶ Listen"}
            </button>
          )}
          <button type="button" onClick={onClose} className="squish min-h-12 flex-1 rounded-full border-2 border-[var(--tech-ink)]/60 font-bold">
            {tx("Got it", "ठीक है")}
          </button>
        </div>
      </div>
    </div>
  );
}
