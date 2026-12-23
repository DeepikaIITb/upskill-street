"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Day, Guided as G } from "@/lib/course";
import { buzz } from "@/lib/haptic";
import { PlayText, Typed, Vanish, useFx, useReducedMotion, useTilt } from "./guided-fx";

/**
 * The guided lesson: one goal, one worked example, practice built from the learner's own life,
 * then feedback that shows what the AI would reply. One progress bar, one main button per screen.
 */

type Props = { day: Day; lang: "en" | "hi"; tag: string; onDone: (answer: number) => void; onClose: () => void };

const FONTS = "https://fonts.googleapis.com/css2?family=Baloo+2:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap";

const strip = (s: string) => s.trim().replace(/[\s.。!?।]+$/u, "");

function fill(tpl: string, vals: string[], name = "") {
  return tpl.replace(/\{name\}/g, name).replace(/\{(\d)\}/g, (_, i) => vals[Number(i)] || "…");
}

function joinList(items: string[], join = [", ", " and "]) {
  if (items.length < 2) return items.join("");
  return items.slice(0, -1).join(join[0]) + join[1] + items[items.length - 1];
}

/** "My manager, Priya" → "Priya"; "Rahul from finance" → "Rahul"; otherwise "there". */
function readerName(who: string) {
  if (who.includes(",")) {
    const n = who.split(",").pop()!.trim();
    if (n) return n.split(/\s+/)[0];
  }
  const caps = who.split(/\s+/).filter((w) => /^[A-Z][a-z]+$/.test(w) && !["My", "The", "Our", "Team"].includes(w));
  return caps[0] ?? "there";
}

function lowerFirst(s: string) {
  return /^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s;
}

function speak(text: string, lang: "en" | "hi") {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang === "hi" ? "hi-IN" : "en-IN";
  u.rate = 0.92;
  window.speechSynthesis.speak(u);
}

type Recog = { lang: string; interimResults: boolean; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onend: (() => void) | null; start: () => void };
function recognizer(): (new () => Recog) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: new () => Recog; webkitSpeechRecognition?: new () => Recog };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/* ---------- small pieces ---------- */

const Icon = {
  close: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  ),
  speaker: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 9v6h4l5 4V5L8 9H4z" />
      <path d="M16 9a3 3 0 010 6M18.5 6.5a7 7 0 010 11" />
    </svg>
  ),
  check: (size = 16, w = 3, draw = false) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" aria-hidden="true">
      <path d="M5 12.5l4.5 4.5L19 7.5" className={draw ? "g-draw" : undefined} />
    </svg>
  ),
  mic: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0014 0M12 18v3" />
    </svg>
  ),
  copy: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15V5a2 2 0 012-2h8" />
    </svg>
  ),
  clock: (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" className="mt-0.5 shrink-0">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  ),
};

const FOOD = [
  <svg key="0" width="44" height="44" viewBox="0 0 48 48" fill="none" stroke="#8A6A3C" strokeWidth="2.2" aria-hidden="true">
    <ellipse cx="24" cy="25" rx="15" ry="11" fill="#F1E2C6" />
    <circle cx="19" cy="22" r="1.2" fill="#8A6A3C" />
    <circle cx="28" cy="27" r="1.2" fill="#8A6A3C" />
  </svg>,
  <svg key="1" width="44" height="44" viewBox="0 0 48 48" fill="none" stroke="#8C4A7A" strokeWidth="2.2" strokeLinejoin="round" aria-hidden="true">
    <path d="M24 8c2 5 13 9 13 21a13 13 0 01-26 0C11 17 22 13 24 8z" fill="#F0DDEA" />
    <path d="M24 16v22" />
  </svg>,
  <svg key="2" width="44" height="44" viewBox="0 0 48 48" fill="none" stroke="#4F6F86" strokeWidth="2.2" strokeLinejoin="round" aria-hidden="true">
    <path d="M8 22h32l-4 14a4 4 0 01-4 3H16a4 4 0 01-4-3z" fill="#E4EEF5" />
    <path d="M14 22c2-4 6-5 10-5s8 1 10 5" />
  </svg>,
];

function Listen({ label, text, lang }: { label: string; text: string; lang: "en" | "hi" }) {
  const [ok, setOk] = useState(false);
  useEffect(() => setOk(typeof window !== "undefined" && "speechSynthesis" in window), []);
  if (!ok) return null;
  return (
    <div className="flex justify-center">
      <button type="button" className="g-voice" onClick={() => speak(text, lang)}>
        {Icon.speaker}
        {label}
      </button>
    </div>
  );
}

/* ---------- the lesson ---------- */

export function GuidedLesson({ day, lang, tag, onDone, onClose }: Props) {
  const g = day.guided as G;
  const home = !!g.practice.groups;
  const [screen, setScreen] = useState(0); // 0 goal · 1 example · 2 practice · 3 feedback
  const [picks, setPicks] = useState<number[][]>(() => (g.practice.groups ?? []).map(() => []));
  const [notes, setNotes] = useState<string[]>(() => (g.practice.fields ?? []).map(() => ""));
  const [copied, setCopied] = useState(false);
  const [listening, setListening] = useState(false);
  const [canSpeakIn, setCanSpeakIn] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const fx = useFx(reduced);
  const tilt = useTilt(reduced);
  const [flipped, setFlipped] = useState(false);
  const [vagueGone, setVagueGone] = useState(false);
  const by = lang === "hi" ? "word" : "letter";

  useEffect(() => setCanSpeakIn(!!recognizer()), []);
  useEffect(() => {
    topRef.current?.scrollIntoView({ block: "start" });
    window.speechSynthesis?.cancel?.();
  }, [screen]);

  // the learner's answer to each group or field, as words
  const vals = useMemo(() => {
    if (g.practice.groups)
      return g.practice.groups.map((grp, i) => {
        const chosen = picks[i].map((k) => grp.options[k]);
        return grp.multi ? joinList(chosen, g.practice.join) : (chosen[0] ?? "");
      });
    // mid-sentence notes start lower case ("for my manager", "asking for feedback"); the middle one starts a sentence
    return notes.map((n, i) => (i === 1 ? strip(n) : lowerFirst(strip(n))));
  }, [g, picks, notes]);

  const prompt = fill(g.practice.template, vals);
  const checks = vals.map((v) => v.length > 0);
  const complete = checks.every(Boolean);
  const canAsk = home ? complete : vals[1]?.length > 0;

  const reply = useMemo(() => {
    const f = g.feedback;
    if (f.replies) {
      const chosen = picks[0] ?? [];
      const hit = f.replies.find((r) => r.when.every((k) => chosen.includes(k)));
      return (hit?.lines ?? f.reply_fallback ?? []).map((l) => fill(l, vals));
    }
    if (f.draft) {
      const v = [...vals];
      v[2] = lowerFirst(v[2]);
      return [fill(f.draft, v, readerName(notes[0] ?? ""))];
    }
    return [];
  }, [g, picks, vals, notes]);

  const pick = (gi: number, k: number) => {
    buzz();
    setPicks((p) =>
      p.map((row, i) => {
        if (i !== gi) return row;
        if (!g.practice.groups![gi].multi) return [k];
        return row.includes(k) ? row.filter((x) => x !== k) : [...row, k];
      }),
    );
  };

  // say "tomatoes, rice, 4 people, 30 minutes" and the matching chips get picked
  const sayIt = () => {
    const R = recognizer();
    if (!R || !g.practice.groups) return;
    const r = new R();
    r.lang = lang === "hi" ? "hi-IN" : "en-IN";
    r.interimResults = false;
    r.onresult = (e) => {
      const said = Array.from(e.results).map((x) => x[0].transcript).join(" ").toLowerCase();
      setPicks((p) =>
        g.practice.groups!.map((grp, gi) => {
          const found = grp.options.map((o, k) => (said.includes(o.toLowerCase().replace("+", "")) ? k : -1)).filter((k) => k >= 0);
          if (!found.length) return p[gi];
          return grp.multi ? Array.from(new Set([...p[gi], ...found])) : [found[found.length - 1]];
        }),
      );
    };
    r.onend = () => setListening(false);
    setListening(true);
    r.start();
  };

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked: the text is still on screen */
    }
  };

  const next = () => {
    buzz();
    setScreen((s) => s + 1);
  };

  const askText = g.example.ask.map((m) => m.t).join("");

  return (
    <div className="g-wrap" lang={lang} onPointerDown={(e) => fx.ripple(e.clientX, e.clientY)}>
      <link rel="stylesheet" href={FONTS} precedence="default" />
      {fx.layer}
      <div className="g-col">
        <div ref={topRef} className="g-top">
          <button type="button" className="g-ib" aria-label={g.ui.close} onClick={onClose}>
            {Icon.close}
          </button>
          <div className="g-bar" role="progressbar" aria-valuemin={1} aria-valuemax={4} aria-valuenow={screen + 1}>
            <span style={{ width: `${(screen + 1) * 25}%` }} />
          </div>
        </div>

        {/* 1 · goal */}
        {screen === 0 && (
          <section className="g-screen g-rise">
            <div className="flex flex-wrap gap-2">
              <span className="g-pill g-pill-accent">{tag}</span>
              <span className="g-pill">{lang === "hi" ? `${g.minutes} मिनट` : `${g.minutes} min`}</span>
            </div>
            <PlayText text={day.title} by={by} className="g-h1" />
            <div className="g-tint">
              <p className="g-kicker">{g.objective_label}</p>
              <p className="g-objective">{g.objective}</p>
            </div>
            {g.scene && (
              <div className="g-soft flex gap-3.5">
                {Icon.clock}
                <div>
                  <p className="g-kicker g-soft-ink">{g.scene.label}</p>
                  <p className="mt-1 text-base leading-relaxed">{g.scene.text}</p>
                </div>
              </div>
            )}
            {g.tiles && (
              <div className="grid grid-cols-2 gap-3">
                {g.tiles.map((t, i) =>
                  i < g.tiles!.length - 1 ? (
                    <div key={t} className="g-tile" {...tilt}>
                      {FOOD[i % FOOD.length]}
                      <span>{t}</span>
                    </div>
                  ) : (
                    <button key={t} type="button" className={`g-tile g-tile-q g-flip ${flipped ? "g-flipped" : ""}`} aria-pressed={flipped} onClick={() => setFlipped((f) => !f)}>
                      <span className="g-face">
                        <span className="text-4xl font-bold leading-none" aria-hidden="true">?</span>
                        <span>{t}</span>
                      </span>
                      <span className="g-face g-back">
                        <span className="text-sm font-semibold opacity-80">AI</span>
                        <span>{g.example.reply[0].replace(/[:：]$/, "")}</span>
                      </span>
                    </button>
                  ),
                )}
              </div>
            )}
            <div className="flex-1" />
            {home && <Listen label={g.ui.listen} lang={lang} text={`${day.title}. ${g.objective_label}: ${g.objective}`} />}
            <button type="button" className="g-next" onClick={next}>
              {g.ui.start}
            </button>
          </section>
        )}

        {/* 2 · worked example */}
        {screen === 1 && (
          <section className="g-screen g-rise">
            <div>
              <p className="g-kicker g-accent-ink">{g.example.kicker}</p>
              <PlayText as="h2" text={g.example.title} by={by} className="g-h2" />
            </div>
            {g.example.vague && (
              <div className="g-card">
                <p className="g-kicker g-muted">{g.example.vague.label}</p>
                <p className="mt-1 font-semibold">&ldquo;{g.example.vague.prompt}&rdquo;</p>
                <div className="g-replyline g-muted">
                  <Vanish text={`“${g.example.vague.reply}”`} gone={vagueGone} onGone={() => setVagueGone((v) => !v)} />
                </div>
                <p className={`mt-1.5 font-bold g-accent-ink ${vagueGone ? "g-verdict-pop" : "text-sm"}`}>
                  {vagueGone ? g.example.vague.verdict : lang === "hi" ? "जवाब पर टैप कीजिए" : "Tap the reply"}
                </p>
              </div>
            )}
            {home ? (
              <div className="g-chat">
                <p className="g-bubble-me">
                  {g.example.ask.map((m, i) =>
                    m.n ? (
                      <mark key={i} className="g-mark">
                        {"①②③"[m.n - 1]} {m.t}
                      </mark>
                    ) : (
                      <span key={i}>{m.t}</span>
                    ),
                  )}
                </p>
                <Typed lines={g.example.reply} boldFirst className="g-bubble-ai" />
              </div>
            ) : (
              <div className="g-card g-card-accent">
                <p className="g-kicker g-accent">{g.example.label}</p>
                <p className="mt-1 font-medium leading-relaxed">
                  &ldquo;
                  {g.example.ask.map((m, i) =>
                    m.n ? (
                      <mark key={i} className="g-mark">
                        {m.t}
                      </mark>
                    ) : (
                      <span key={i}>{m.t}</span>
                    ),
                  )}
                  &rdquo;
                </p>
                <Typed lines={[`“${g.example.reply.join(" ")}”`]} className="g-replyline" />
              </div>
            )}
            {home ? (
              <ol className="flex flex-col gap-2">
                {g.example.parts.map((p, i) => (
                  <li key={p} className="flex items-center gap-2.5 text-[1.06rem]">
                    <span className="g-num">{i + 1}</span>
                    {p}
                  </li>
                ))}
              </ol>
            ) : (
              <div className="flex gap-2">
                {g.example.parts.map((p, i) => (
                  <span key={p} className="g-legend" style={{ flex: i === 1 ? 1.6 : 1 }}>
                    {p}
                  </span>
                ))}
              </div>
            )}
            <div className="flex-1" />
            {home && <Listen label={g.ui.listen_again} lang={lang} text={`${askText} ${g.example.reply.join(" ")}`} />}
            <button type="button" className="g-next" onClick={next}>
              {g.ui.next}
            </button>
          </section>
        )}

        {/* 3 · practice */}
        {screen === 2 && (
          <section className="g-screen g-rise">
            <div>
              <PlayText as="h2" text={g.practice.title} by={by} className="g-h2" />
              <p className="mt-0.5 g-muted">{g.practice.sub}</p>
            </div>
            {g.practice.groups?.map((grp, gi) => (
              <fieldset key={grp.label} className="min-w-0">
                {gi > 0 && <legend className="mb-1.5 font-semibold">{grp.label}</legend>}
                {gi === 0 && <legend className="sr-only">{grp.label}</legend>}
                <div className="flex flex-wrap gap-2">
                  {grp.options.map((o, k) => {
                    const on = picks[gi].includes(k);
                    return (
                      <button key={o} type="button" aria-pressed={on} className={`g-chip ${on ? "g-on" : ""}`} onClick={(e) => {
                          pick(gi, k);
                          if (!on) fx.burst(e.currentTarget, "var(--g-accent)");
                        }}>
                        {on && grp.multi && Icon.check()}
                        {o}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            ))}
            {g.practice.fields?.map((f, i) => (
              <div key={f.label} className="flex flex-col gap-1.5">
                <label htmlFor={`gf${i}`} className="text-[0.9rem] font-bold">
                  {f.label}
                </label>
                {i === 1 ? (
                  <textarea id={`gf${i}`} rows={3} className="g-field" placeholder={f.placeholder} value={notes[i]} onChange={(e) => setNotes((n) => n.map((x, j) => (j === i ? e.target.value : x)))} />
                ) : (
                  <input id={`gf${i}`} className="g-field" placeholder={f.placeholder} value={notes[i]} onChange={(e) => setNotes((n) => n.map((x, j) => (j === i ? e.target.value : x)))} />
                )}
              </div>
            ))}
            {(home ? picks[0].length > 0 : notes.some((n) => n.trim())) && (
              <div className="g-soft">
                <p className="g-kicker g-soft-ink">{g.practice.preview_label}</p>
                <p className="mt-0.5 leading-relaxed">{prompt}</p>
              </div>
            )}
            {g.practice.tip && <p className="g-tip">{g.practice.tip}</p>}
            <div className="flex-1" />
            <div className="flex gap-2.5">
              {home && canSpeakIn && (
                <button type="button" className={`g-mic ${listening ? "g-mic-on" : ""}`} aria-label={g.ui.voice ?? "Speak"} onClick={sayIt}>
                  {Icon.mic}
                </button>
              )}
              <button type="button" className="g-next flex-1" disabled={!canAsk} onClick={next}>
                {g.practice.cta}
              </button>
            </div>
          </section>
        )}

        {/* 4 · feedback */}
        {screen === 3 && (
          <section className="g-screen g-rise">
            <div className="flex items-center gap-3">
              <span className={`g-badge ${complete ? "" : "g-badge-part"}`}>{complete ? Icon.check(26, 2.6, true) : <span className="text-2xl font-bold">!</span>}</span>
              <h2 className="g-h2">{complete ? g.feedback.good : g.feedback.partial}</h2>
            </div>
            {reply.length > 0 && (
              <div className="g-card">
                <p className="g-kicker g-accent-ink">{g.feedback.reply_label}</p>
                <Typed lines={reply} boldFirst className="mt-1 leading-relaxed" />
              </div>
            )}
            <div>
              <p className="mb-2 font-semibold">{complete ? g.feedback.checks_label : g.feedback.missing}</p>
              {home ? (
                <div className="flex gap-2">
                  {g.feedback.checks.map((c, i) => (
                    <span key={c} className={`g-check ${checks[i] ? "" : "g-check-miss"}`}>
                      {checks[i] ? "✓" : "+"} {c}
                    </span>
                  ))}
                </div>
              ) : (
                <ul className="flex flex-col gap-1.5">
                  {g.feedback.checks.map((c, i) => (
                    <li key={c} className={`flex items-center gap-2 font-semibold ${checks[i] ? "" : "g-muted"}`}>
                      <span className={checks[i] ? "g-good" : "g-muted"}>{checks[i] ? Icon.check(20, 2.6) : <span className="inline-block w-5 text-center">+</span>}</span>
                      {c}
                    </li>
                  ))}
                </ul>
              )}
            </div>
            {g.feedback.tip && (
              <div className="g-soft">
                <p className="g-kicker g-soft-ink">{g.feedback.tip.label}</p>
                <p className="mt-0.5 leading-relaxed">{g.feedback.tip.text}</p>
              </div>
            )}
            {g.feedback.template && (
              <div className="g-template">
                <div className="flex items-center justify-between gap-2">
                  <p className="g-kicker g-accent-ink">{g.feedback.template.label}</p>
                  <button type="button" className="g-copy" onClick={() => copy(g.feedback.template!.text)}>
                    {Icon.copy}
                    {copied ? g.ui.copied : g.ui.copy}
                  </button>
                </div>
                <p className="mt-1.5 text-[0.92rem] leading-relaxed">{g.feedback.template.text}</p>
              </div>
            )}
            {home && (
              <button type="button" className="g-voice mx-auto" onClick={() => copy(prompt)}>
                {Icon.copy}
                {copied ? g.ui.copied : g.ui.copy}
              </button>
            )}
            <div className="flex-1" />
            <button type="button" className="g-next" onClick={() => onDone(complete ? 1 : 0)}>
              {g.feedback.done}
            </button>
          </section>
        )}
      </div>
    </div>
  );
}
