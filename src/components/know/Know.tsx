"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Fizz } from "@/components/Fizz";
import { Cube, Sphere } from "@/components/Depth";
import type { Card, Tech } from "@/lib/course";
import { useT } from "@/lib/i18n";
import { captionsPref, clipUrl, joinSentences, loadVoice, mouthAt, setCaptionsPref, setSoundPref, soundPref, techScript, useVoiceLang, type Clip, type VoiceManifest } from "@/lib/voice";

// fixed colours (not theme-driven) so the story looks the same in light and dark
const STYLES = [
  { bg: "#F3EBDC", ink: "#2F3E4C", accent: "#E8704F", shape: "#A7B8CB" },
  { bg: "#A7B8CB", ink: "#2F3E4C", accent: "#7E2A14", shape: "#F3EBDC" },
  { bg: "#2F3E4C", ink: "#F1E6D0", accent: "#F08A6B", shape: "#3D5063" },
  { bg: "#F3EBDC", ink: "#2F3E4C", accent: "#C2532F", shape: "#E8704F" },
];

type Slide = { kind: "cover" } | { kind: "card"; card: Card; n: number } | { kind: "tech"; tech: Tech } | { kind: "end" };

// the "Word of the day" slide: a dark terminal look, same in light and dark mode
const TECH_STYLE = { bg: "#1B232C", ink: "#F1E6D0", accent: "#F08A6B", shape: "#2F3E4C" };

/** reading time: short slides go quicker, long ones linger */
function duration(s: Slide) {
  if (s.kind === "tech") return Math.min(12000, Math.max(7000, 2500 + `${s.tech.body} ${s.tech.example ?? ""}`.split(/\s+/).length * 230));
  if (s.kind !== "card") return 3200;
  const words = `${s.card.heading} ${s.card.body}`.split(/\s+/).length;
  return Math.min(9500, Math.max(5000, 2200 + words * 260));
}

/** what Fizz says on each slide (must match slides() in scripts/make-voice.py) */
function script(s: Slide, day: number, title: string) {
  if (s.kind === "cover") return joinSentences(`Day ${day}`, title);
  if (s.kind === "card") return joinSentences(s.card.heading, s.card.body);
  if (s.kind === "tech") return techScript(s.tech);
  return "That's the idea. Your turn! Tap the button below.";
}

const AFTER_LINE = 700; // short beat after Fizz finishes before the next slide

/**
 * Auto-playing story, like a short video made from the day's cards.
 * Tap the picture to pause, or use the ‹ ❚❚ › controls underneath.
 * Starts paused when the phone asks for reduced motion.
 */
export function StoryPlayer({
  day,
  title,
  cards,
  tech,
  shown,
  onEnd,
}: {
  day: number;
  /** English: what the recordings were made from (used to check a clip still matches) */
  title: string;
  cards: Card[];
  tech?: Tech;
  /** what to show on screen, in the learner's language (defaults to the English) */
  shown?: { title: string; cards: Card[]; tech?: Tech };
  onEnd: () => void;
}) {
  const tx = useT();
  const showTitle = shown?.title ?? title;
  const showCard = (n: number) => shown?.cards[n] ?? cards[n];
  const showTech = shown?.tech ?? tech;
  const slides: Slide[] = [
    { kind: "cover" },
    ...cards.map((card, n) => ({ kind: "card" as const, card, n })),
    ...(tech ? [{ kind: "tech" as const, tech }] : []),
    { kind: "end" },
  ];
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [t, setT] = useState(0); // 0..1 through the current slide
  const elapsed = useRef(0);
  const last = useRef<number | null>(null);
  const startX = useRef<number | null>(null);
  const ended = useRef(false);
  const isLast = i === slides.length - 1;

  // narration: one <audio> element, pre-recorded clip per slide
  const [voice, setVoice] = useState<VoiceManifest | null>(null);
  const [chosen] = useVoiceLang(); // the app-wide language setting (top bar)
  const lang = chosen ?? "en";
  const [sound, setSound] = useState(true);
  const [cc, setCc] = useState(true); // transcript under the story
  const [speaking, setSpeaking] = useState(false);
  const [needsTap, setNeedsTap] = useState(false); // phone blocked sound until the page is tapped
  const audio = useRef<HTMLAudioElement | null>(null);
  const beat = useRef<HTMLAudioElement | null>(null); // quiet lo-fi loop under the story
  const [beatDone, setBeatDone] = useState(false); // story finished: let the beat stop
  const wantBeat = useRef(false);
  const lastRef = useRef(false);
  lastRef.current = isLast;
  const stage = useRef<HTMLDivElement>(null);
  const spoken = useRef(false); // current clip has finished (or failed)

  const key = isLast ? "end" : `d${day}-${i}`;
  const found = voice?.clips[key];
  const clip = found && found.text === script(slides[i], day, title) ? found : null; // edited text: stay silent, never play stale audio
  const narrating = sound && !!clip;

  const go = useCallback(
    (n: number) => {
      const v = Math.max(0, Math.min(slides.length - 1, n));
      elapsed.current = 0;
      setT(0);
      setI(v);
      if (v < slides.length - 1) setBeatDone(false);
    },
    [slides.length],
  );

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) setPaused(true);
    setSound(soundPref());
    setCc(captionsPref());
    const a = new Audio();
    a.preload = "auto";
    a.onplaying = () => setSpeaking(true);
    a.onpause = () => setSpeaking(false);
    a.onended = () => {
      spoken.current = true;
      setSpeaking(false);
      if (lastRef.current) setBeatDone(true);
    };
    a.onerror = () => {
      spoken.current = true; // fall back to the reading timer
      setSpeaking(false);
    };
    audio.current = a;
    const b = new Audio("/audio/beat.mp3");
    b.loop = true;
    b.preload = "auto";
    beat.current = b;
    return () => {
      a.pause();
      a.removeAttribute("src");
      b.pause();
      b.removeAttribute("src");
    };
  }, []);

  // this language's clips (switching drops the old ones first, so a Hindi clip never runs on English timing)
  useEffect(() => {
    let live = true;
    audio.current?.pause();
    setVoice(null);
    loadVoice(lang).then((v) => live && setVoice(v));
    return () => {
      live = false;
    };
  }, [lang]);

  /** play now; if the phone refuses (page not tapped yet), pause the story on a big "Tap to play with sound" button */
  const play = useCallback(() => {
    if (wantBeat.current) beat.current?.play().catch(() => {});
    audio.current?.play().catch((e: Error) => {
      if (e.name === "NotAllowedError") {
        setNeedsTap(true);
        setPaused(true);
      } else spoken.current = true;
    });
  }, []);

  // load this slide's clip
  useEffect(() => {
    const a = audio.current;
    spoken.current = false;
    if (!a) return;
    if (!narrating) {
      a.pause();
      return;
    }
    a.src = clipUrl(lang, key);
    a.currentTime = 0;
    if (!paused || isLast) play();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, narrating]);

  // pause / resume the voice with the story
  useEffect(() => {
    const a = audio.current;
    if (!a || !narrating || spoken.current) return;
    if (paused && !isLast) a.pause();
    else play();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paused]);

  // the beat runs while the story plays with sound on, and stops once Fizz has said the last line
  useEffect(() => {
    wantBeat.current = sound && !!voice && (!paused || isLast) && !beatDone;
    const b = beat.current;
    if (!b) return;
    if (wantBeat.current) b.play().catch(() => {});
    else b.pause();
  }, [sound, voice, paused, isLast, beatDone]);

  // Fizz's mouth follows the loudness of the recording
  useEffect(() => {
    const el = stage.current;
    if (!speaking || !clip || !voice || !el) {
      el?.style.setProperty("--mouth", "1");
      return;
    }
    let raf = 0;
    const tick = () => {
      const a = audio.current;
      if (a) el.style.setProperty("--mouth", mouthAt(clip, voice.fps, a.currentTime).toFixed(2));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [speaking, clip, voice]);

  const toggleCc = () => {
    setCc(!cc);
    setCaptionsPref(!cc);
  };

  const toggleSound = () => {
    const on = !sound;
    setSound(on);
    setSoundPref(on);
    if (!on) audio.current?.pause();
  };

  /** play/pause from a tap. Starts the voice inside the tap itself, which is what phones require for sound. */
  const togglePlay = () => {
    if (isLast) return go(0);
    if (!paused) return setPaused(true);
    setPaused(false);
    setNeedsTap(false);
    const a = audio.current;
    if (a && narrating && !spoken.current && a.getAttribute("src")) play();
  };

  useEffect(() => {
    if (isLast && !ended.current) {
      ended.current = true;
      onEnd();
    }
  }, [isLast, onEnd]);

  // the clock: follows the recording while Fizz talks, otherwise a reading timer
  useEffect(() => {
    if (paused || isLast) {
      last.current = null;
      return;
    }
    let raf = 0;
    let stalled = 0;
    const dur = narrating && clip ? clip.dur * 1000 + AFTER_LINE : duration(slides[i]);
    const tick = (now: number) => {
      const dt = last.current === null || document.hidden ? 0 : now - last.current;
      last.current = document.hidden ? null : now;
      const a = audio.current;
      if (narrating && a && !spoken.current) {
        elapsed.current = Math.min(a.currentTime * 1000, dur - AFTER_LINE);
        stalled = a.paused ? stalled + dt : 0;
        if (stalled > 5000) spoken.current = true; // audio never started: carry on silently
      } else elapsed.current += dt;
      const p = elapsed.current / dur;
      if (p >= 1) return go(i + 1);
      setT(p);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, paused, isLast, narrating]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(i + 1);
      if (e.key === "ArrowLeft") go(i - 1);
      if (e.key === " ") {
        e.preventDefault();
        togglePlay();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const s = slides[i];
  const st = s.kind === "card" ? STYLES[(s.n + 1) % STYLES.length] : s.kind === "tech" ? TECH_STYLE : STYLES[0];
  const cardCount = cards.length;

  return (
    <section aria-roledescription="carousel" aria-label="Today's idea, as a short story" className="flex min-h-0 flex-1 flex-col">
      {/* progress, one segment per slide (cover + cards); fills in real time */}
      <div className="flex shrink-0 gap-1" aria-hidden>
        {slides.slice(0, -1).map((_, j) => (
          <span key={j} className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate/15">
            <span className="block h-full origin-left bg-coral" style={{ transform: `scaleX(${j < i ? 1 : j === i ? t : 0})` }} />
          </span>
        ))}
      </div>

      {/* the "screen": tap to pause, swipe to skip */}
      <div
        ref={stage}
        role="button"
        tabIndex={-1}
        aria-label={paused ? "Play" : "Pause"}
        className="relative mt-3 flex min-h-0 flex-1 cursor-pointer touch-pan-y select-none overflow-hidden rounded-3xl border-2 border-slate shadow-sticker"
        style={{ background: st.bg, color: st.ink }}
        onPointerDown={(e) => (startX.current = e.clientX)}
        onPointerUp={(e) => {
          if (startX.current === null) return;
          const dx = e.clientX - startX.current;
          startX.current = null;
          if (Math.abs(dx) > 40) go(dx < 0 ? i + 1 : i - 1);
          else if (!isLast) togglePlay();
        }}
      >
        {/* decorative shapes: a soft disc plus floating 3D bits */}
        <span aria-hidden className="drift absolute -top-10 -right-12 h-40 w-40 rounded-full" style={{ background: st.shape }} />
        <span aria-hidden className="pointer-events-none absolute top-[38%] right-4 opacity-90">
          <Sphere size={18} color={s.kind === "tech" ? "coral" : "steel"} delay={-1} />
        </span>
        {s.kind !== "card" && (
          <span aria-hidden className="pointer-events-none absolute bottom-24 left-5 opacity-80">
            <Cube size={26} delay={-3} />
          </span>
        )}
        <span aria-hidden className="drift absolute -right-12 -bottom-12 h-28 w-28 rotate-12 rounded-[2rem] border-[3px] border-dashed opacity-25" style={{ borderColor: st.ink, animationDelay: "-3s" }} />

        <div key={i} className="card-in relative flex w-full flex-col p-5" aria-live="polite">
          {s.kind === "cover" && (
            <>
              <span className="label pop-in self-start rounded-full border-2 px-3 py-1 text-[0.7rem]" style={{ borderColor: st.ink }}>
                {tx(`Day ${day} · ${cardCount} ideas${tech ? " + word of the day" : ""}`, `दिन ${day} · ${cardCount} आइडिया${tech ? " + आज का शब्द" : ""}`)}
              </span>
              <h2 className="headline mt-4 text-[2.3rem] leading-[1.02]">
                <Words text={showTitle} />
              </h2>
              <div className="mt-auto flex items-end justify-between">
                <p className="label fade-late mb-2 text-[0.7rem]">{tx("About a minute ▶", "बस एक मिनट ▶")}</p>
                <Fizz width={120} mood="happy" talking={speaking} />
              </div>
            </>
          )}

          {s.kind === "card" && (
            <>
              <div className="flex items-start justify-between">
                <span className="pop-in relative grid h-28 w-28 place-items-center rounded-full border-2 text-[3.8rem] leading-none shadow-stamp" style={{ borderColor: st.ink, background: st.shape }} aria-hidden>
                  {s.card.emoji ?? "💡"}
                  <span className="headline absolute -top-1 -right-2 grid h-10 w-10 place-items-center rounded-full text-[1.1rem]" style={{ background: st.ink, color: st.bg }}>
                    {String(s.n + 1).padStart(2, "0")}
                  </span>
                </span>
                {/* Fizz presents each idea, and talks while the voice plays */}
                <span className="pop-in mr-1" style={{ animationDelay: "0.15s" }}>
                  <Fizz width={92} talking={speaking} />
                </span>
              </div>
              <h2 className="headline mt-auto text-[2.15rem] leading-[1.05]">
                <Words text={showCard(s.n).heading} />
              </h2>
              <p className="fade-late mt-3 mb-2 text-[1.15rem] leading-snug font-medium">{showCard(s.n).body}</p>
              <span className="sr-only">
                {tx(`Idea ${s.n + 1} of ${cardCount}`, `आइडिया ${s.n + 1} / ${cardCount}`)}
              </span>
            </>
          )}

          {s.kind === "tech" && (
            <>
              <div className="flex items-center justify-between">
                <span className="label pop-in rounded-full px-3 py-1 text-[0.66rem]" style={{ background: st.accent, color: "#1B232C" }}>
                  ⚙ {tx("Word of the day", "आज का शब्द")}
                </span>
                <span className="pop-in" style={{ animationDelay: "0.15s" }}>
                  <Fizz width={70} talking={speaking} />
                </span>
              </div>
              <p className="label mt-3 text-[0.62rem] opacity-70">{tx("Tech word · in simple words", "टेक शब्द · आसान भाषा में")}</p>
              <h2 className="mt-1 font-mono text-[1.85rem] leading-[1.05] font-bold" style={{ color: st.accent }}>
                <span className="caret">{s.tech.term}</span>
              </h2>
              <p className="fade-late font-serif text-[1.05rem] italic opacity-85">= {showTech?.full ?? s.tech.full}</p>
              <p className="fade-late mt-3 text-[1rem] leading-snug font-medium">{showTech?.body ?? s.tech.body}</p>
              {s.tech.example && (
                <pre
                  className="fade-late mt-auto mb-1 overflow-x-auto rounded-xl border px-3 py-2.5 font-mono text-[0.78rem] leading-[1.45] whitespace-pre"
                  style={{ borderColor: "rgb(241 230 208 / 0.25)", background: "rgb(0 0 0 / 0.28)", animationDelay: "0.9s" }}
                >
                  {s.tech.example}
                </pre>
              )}
            </>
          )}

          {s.kind === "end" && (
            <div className="flex flex-1 flex-col items-center justify-center text-center">
              <Fizz width={130} mood="happy" talking={speaking} />
              <h2 className="headline mt-4 text-[2rem] leading-tight">
                <Words text={tx("That's the idea.", "बस, यही था आइडिया.")} />
              </h2>
              <p className="fade-late mt-2 text-[1.05rem] font-medium">{tx("Your turn. Hit the button below 👇", "अब आपकी बारी. नीचे वाला बटन दबाइए 👇")}</p>
            </div>
          )}
        </div>

        {paused && !isLast && (
          <span aria-hidden className="fade-in absolute inset-0 flex flex-col items-center justify-center gap-3 bg-navy/35">
            <span className={`grid h-20 w-20 place-items-center rounded-full bg-coral text-white shadow-stamp ${needsTap ? "cta-nudge" : ""}`}>
              <PlayIcon size={34} />
            </span>
            <span className="rounded-full border-2 border-slate bg-paper px-4 py-1.5 text-[0.95rem] font-bold text-slate shadow-stamp">
              {needsTap ? tx("🔊 Tap to play with sound", "🔊 आवाज़ के साथ चलाने के लिए टैप करें") : tx("Tap to play", "चलाने के लिए टैप करें")}
            </span>
          </span>
        )}
      </div>

      {/* transcript: what Fizz is saying right now, in the chosen language, words lighting up as they're spoken */}
      {cc && narrating && clip && (
        <Transcript key={`${lang}-${key}`} clip={clip} lang={lang} at={(t * (clip.dur * 1000 + AFTER_LINE)) / 1000} />
      )}

      {/* visible controls, like a video player */}
      <div className="mt-2 flex shrink-0 items-center justify-center gap-3">
        {voice ? (
          <CtrlButton label={cc ? tx("Hide the transcript", "ट्रांसक्रिप्ट छुपाएँ") : tx("Show the transcript", "ट्रांसक्रिप्ट दिखाएँ")} onClick={toggleCc} pressed={cc}>
            <span className={`rounded-[5px] border-2 border-current px-[3px] font-mono text-[0.62rem] leading-[1.15] font-bold ${cc ? "" : "opacity-40"}`}>CC</span>
          </CtrlButton>
        ) : (
          <span className="w-11" aria-hidden />
        )}
        <CtrlButton label={tx("Previous", "पिछला")} onClick={() => go(i - 1)} disabled={i === 0}>
          ‹
        </CtrlButton>
        <CtrlButton label={paused ? tx("Play", "चलाएँ") : tx("Pause", "रोकें")} onClick={togglePlay} big>
          {isLast ? "↺" : paused ? <PlayIcon size={20} /> : "❚❚"}
        </CtrlButton>
        <CtrlButton label={tx("Next", "अगला")} onClick={() => go(i + 1)} disabled={isLast}>
          ›
        </CtrlButton>
        {voice ? (
          <CtrlButton label={sound ? tx("Mute Fizz's voice", "फ़िज़ की आवाज़ बंद करें") : tx("Turn on Fizz's voice", "फ़िज़ की आवाज़ चालू करें")} onClick={toggleSound} pressed={sound}>
            <span className="text-[1.15rem]">{sound ? "🔊" : "🔇"}</span>
          </CtrlButton>
        ) : (
          <span className="w-11" aria-hidden />
        )}
      </div>
    </section>
  );
}

/** split narration into whole sentences; only a very long one is broken (at a comma) so it fits three lines */
function captionLines(text: string): string[] {
  const out: string[] = [];
  for (const sentence of text.split(/(?<=[.!?।])\s+/)) {
    if (sentence.length <= 150) {
      if (sentence.trim()) out.push(sentence.trim());
      continue;
    }
    let line = "";
    for (const part of sentence.split(/(?<=,)\s+/)) {
      if (line && line.length + part.length > 130) {
        out.push(line);
        line = part;
      } else line = line ? `${line} ${part}` : part;
    }
    if (line) out.push(line);
  }
  return out;
}

/**
 * Live transcript. There are no word timestamps, so it spreads the clip's speaking time over the
 * text by length (the recordings keep a steady pace, so this stays close), with a small pause per line.
 */
function Transcript({ clip, lang, at }: { clip: Clip; lang: string; at: number }) {
  const lines = useMemo(() => captionLines(clip.said ?? clip.text), [clip]);
  const PAUSE = 8; // a line break "costs" about this many characters of time
  const weights = lines.map((l) => l.length + PAUSE);
  const total = weights.reduce((a, b) => a + b, 0);
  const lead = clip.lead ?? 0.3;
  const p = Math.max(0, Math.min(1, (at - lead) / Math.max(0.5, clip.dur - lead - 0.1)));
  let pos = p * total;
  let n = 0;
  while (n < lines.length - 1 && pos > weights[n]) pos -= weights[n++];
  const words = lines[n].split(" ");
  const done = at < lead ? 0 : Math.min(1, pos / lines[n].length) * lines[n].length;
  let count = 0;
  return (
    <div className="mt-2 flex min-h-[4.4rem] shrink-0 items-center rounded-2xl bg-navy px-4 py-2 text-center text-[#F1E6D0] shadow-stamp" aria-hidden>
      <p lang={lang} className={`w-full leading-snug font-medium ${lang === "hi" ? "text-[0.98rem]" : "text-[0.92rem]"}`}>
        {words.map((w, k) => {
          const spoken = count <= done;
          count += w.length + 1;
          return (
            <span key={k} className="transition-opacity duration-150" style={{ opacity: spoken ? 1 : 0.42 }}>
              {w}{" "}
            </span>
          );
        })}
      </p>
    </div>
  );
}

function Words({ text }: { text: string }) {
  return (
    <>
      {text.split(" ").map((w, k) => (
        <span key={k} className="word" style={{ animationDelay: `${0.12 + k * 0.07}s` }}>
          {w}&nbsp;
        </span>
      ))}
    </>
  );
}

function CtrlButton({ label, onClick, disabled, big, pressed, children }: { label: string; onClick: () => void; disabled?: boolean; big?: boolean; pressed?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      onClick={onClick}
      disabled={disabled}
      className={`squish grid place-items-center rounded-full border-2 border-slate font-bold text-slate disabled:opacity-30 ${big ? "h-12 w-12 bg-slate text-[0.95rem] !text-beige" : "h-11 w-11 bg-paper text-2xl leading-none"}`}
    >
      {children}
    </button>
  );
}

function PlayIcon({ size }: { size: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden>
      <path d="M8 5v14l11-7z" />
    </svg>
  );
}

function youtubeId(url: string): string | null {
  const m = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/))([\w-]{11})/);
  return m ? m[1] : null;
}

/**
 * MP4 plays natively. YouTube (unlisted is fine) loads nothing until tapped,
 * then uses the privacy-enhanced youtube-nocookie player.
 */
export function VideoPlayer({ url, title }: { url: string; title: string }) {
  const [play, setPlay] = useState(false);
  const yt = youtubeId(url);

  if (!yt) {
    return (
      <video controls playsInline preload="metadata" className="aspect-[9/16] max-h-[65dvh] w-full rounded-2xl bg-navy object-contain shadow-soft">
        <source src={url} />
        Your browser can&apos;t play this video.
      </video>
    );
  }

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-navy shadow-soft">
      {play ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&rel=0&modestbranding=1&playsinline=1`}
          title={title}
          allow="autoplay; encrypted-media; picture-in-picture"
          allowFullScreen
          className="absolute inset-0 h-full w-full"
        />
      ) : (
        <button onClick={() => setPlay(true)} className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-white" aria-label={`Play video: ${title}`}>
          <span className="grid h-16 w-16 place-items-center rounded-full bg-coral shadow-stamp">
            <svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" aria-hidden>
              <path d="M8 5v14l11-7z" />
            </svg>
          </span>
          <span className="label text-white">Tap to play · about 60 sec</span>
        </button>
      )}
    </div>
  );
}
