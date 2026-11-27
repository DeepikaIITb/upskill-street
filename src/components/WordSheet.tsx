"use client";

import { useEffect, useRef, useState } from "react";
import type { Day } from "@/lib/course";
import { clipUrl, loadVoice, techKey, techScript, useVoiceLang, type Clip } from "@/lib/voice";

/**
 * Word of the day, explained in full: the word, what it means in simple words, the longer
 * explanation and the little example. In Hindi mode the Hindi explanation comes first.
 * ▶ Listen plays Fizz explaining it, in the chosen language.
 */
export function WordSheet({ day, onClose }: { day: Day; onClose: () => void }) {
  const t = day.tech!;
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
      if (live) setClip(c && c.text === techScript(t) ? c : null); // stale recording: no Listen button
    });
    return () => {
      live = false;
    };
  }, [l, key, t]);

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

  // the Hindi narration, minus its spoken intro ("आज का शब्द है <word>."), reads as the explanation
  const hindi = l === "hi" && clip?.said ? clip.said.split(". ").slice(1).join(". ") : null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" role="dialog" aria-modal="true" aria-labelledby="word-title">
      <button aria-label="Close" className="fade-in absolute inset-0 bg-navy/45" onClick={onClose} />
      <div className="sheet relative max-h-[88dvh] w-full max-w-md overflow-y-auto rounded-t-3xl border-t-2 border-slate bg-[#1B232C] px-6 pt-3 pb-7 text-[#F1E6D0]">
        <div aria-hidden className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-[#F1E6D0]/25" />
        <p className="label text-[0.62rem] text-[#F1E6D0]/70">⚙ Word of the day · Day {day.day}</p>
        <h2 id="word-title" className="mt-1 font-mono text-[2rem] leading-tight font-bold text-[#F08A6B]">
          {t.term}
        </h2>
        <p className="font-serif text-[1.1rem] italic opacity-90">= {t.full}</p>

        {hindi && (
          <p lang="hi" className="mt-4 rounded-2xl bg-[#F1E6D0]/[0.08] px-4 py-3 text-[1.05rem] leading-relaxed">
            {hindi}
          </p>
        )}
        <p className={`mt-4 leading-snug ${hindi ? "text-[0.9rem] opacity-75" : "text-[1.02rem]"}`}>{t.body}</p>
        {t.example && (
          <pre className="mt-4 overflow-x-auto rounded-xl border border-[#F1E6D0]/25 bg-black/30 px-3 py-2.5 font-mono text-[0.78rem] leading-[1.45] whitespace-pre">{t.example}</pre>
        )}

        <div className="mt-5 flex gap-2.5">
          {clip && (
            <button
              type="button"
              onClick={listen}
              className="squish btn-3d flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full border-2 border-[#F1E6D0] bg-coral font-bold text-white"
            >
              {playing ? "❚❚ Stop" : l === "hi" ? "▶ सुनिए" : "▶ Listen"}
            </button>
          )}
          <button type="button" onClick={onClose} className="squish min-h-12 flex-1 rounded-full border-2 border-[#F1E6D0]/60 font-bold">
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
