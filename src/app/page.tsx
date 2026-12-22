"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Fizz } from "@/components/Fizz";
import { Stage } from "@/components/Model";
import { isTrack, topicsFor, TRACKS, type Track } from "@/lib/topics";
import { LangChoice, LangToggle } from "@/components/Lang";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Accent, Button, Headline, Logo, QuoteBand, Screen } from "@/components/ui";
import { createProfile, load } from "@/lib/progress";
import { getVoiceLang, setVoiceLang, type VoiceLang } from "@/lib/voice";
import { Pointer } from "@/components/Pointer";
import { useT } from "@/lib/i18n";

const input =
  "mt-1.5 h-13 w-full rounded-xl border-2 border-slate bg-paper px-4 text-lg font-sans font-normal normal-case tracking-normal text-slate placeholder:text-muted focus:outline-none focus:ring-4 focus:ring-coral/40";

export default function Welcome() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [ready, setReady] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [lang, setLang] = useState<VoiceLang | null>(null);
  // two products on one app: Ghar ka AI (home) and AI at Work (work). A landing link can preselect one: /?track=work
  const [track, setTrack] = useState<Track>("home");
  const nameRef = useRef<HTMLInputElement>(null);
  const t = useT();

  // already joined on this phone? straight to Today
  useEffect(() => {
    if (load().profile) router.replace("/today");
    else {
      const fromLink = new URLSearchParams(window.location.search).get("track");
      const tr: Track = isTrack(fromLink) ? fromLink : "home";
      setTrack(tr);
      // Hindi first for home, English first for work, unless they already picked a language (the top button switches)
      const l = getVoiceLang() ?? TRACKS.find((x) => x.id === tr)!.lang;
      setVoiceLang(l);
      setLang(l);
      setReady(true);
    }
  }, [router]);

  useEffect(() => {
    if (sheet) setTimeout(() => nameRef.current?.focus(), 250);
  }, [sheet]);

  function start(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !lang) return;
    setVoiceLang(lang);
    createProfile(name, track);
    router.push("/today");
  }

  return (
    <Screen
      stage={
        <Stage
          model="sign"
          kicker={t("Welcome to", "आपका स्वागत है")}
          title={
            <>
              Upskill <Accent>Street.</Accent>
            </>
          }
          note={
            track === "work"
              ? t("A few minutes a weekday. Use AI well at work.", "हफ़्ते के दिनों में बस कुछ मिनट. काम में AI का सही इस्तेमाल.")
              : t("A few minutes a day. AI, your phone, and staying safe online.", "रोज़ बस कुछ मिनट. AI, फ़ोन और ऑनलाइन सुरक्षा.")
          }
        />
      }
    >
      <header className="flex shrink-0 items-start justify-between">
        <div className="flex items-center gap-1">
          <Logo href="/" />
          <LangToggle />
          <ThemeToggle />
        </div>
      </header>

      <Headline size="xl" className="mt-1 !text-[2.75rem]">
        {t.hi ? (
          <>
            अटकने वाले आप <Accent>अकेले नहीं.</Accent>
          </>
        ) : (
          <>
            You&apos;re not the only one <Accent>stuck.</Accent>
          </>
        )}
      </Headline>
      <p className="mt-3 text-lg leading-snug text-muted">
        {t("A few minutes a day. Any lesson, any time. In हिंदी or English.", "रोज़ बस कुछ मिनट. कोई भी पाठ, कभी भी. हिंदी में.")}
      </p>

      {/* which product: two big cards, like the "what's your goal" step in most learning apps */}
      <p className="label mt-5 text-[0.7rem] text-muted">{t("I want to learn AI", "मुझे AI सीखना है")}</p>
      <div role="radiogroup" aria-label={t("Learn AI for", "AI किसके लिए सीखें")} className="mt-2 grid shrink-0 grid-cols-2 gap-3">
        {TRACKS.map((tk) => {
          const on = tk.id === track;
          return (
            <button
              key={tk.id}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => setTrack(tk.id)}
              className={`squish relative flex flex-col items-start gap-2 rounded-3xl px-4 pt-4 pb-4 text-left transition-all ${on ? "bg-paper shadow-soft ring-[3px] ring-coral" : "bg-paper/55 ring-1 ring-line"}`}
            >
              <span aria-hidden className={`grid h-12 w-12 place-items-center rounded-2xl text-[1.6rem] leading-none ${on ? "bg-coral/20" : "bg-beige/80"}`}>
                {tk.emoji}
              </span>
              <span className="text-[1.05rem] leading-tight font-bold text-slate">{t.hi ? tk.title.hi : tk.title.en}</span>
              <span className="text-[0.8rem] leading-snug text-muted">{t.hi ? tk.line.hi : tk.line.en}</span>
              {on && (
                <span aria-hidden className="absolute top-3 right-3 grid h-6 w-6 place-items-center rounded-full bg-coral text-[0.8rem] font-bold text-white">
                  ✓
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* what's inside: small pills, so the screen stays calm */}
      <ul className="rise-in mt-4 flex shrink-0 flex-wrap gap-1.5" aria-label={t("Topics", "विषय")}>
        {topicsFor(track).map((tp) => (
          <li key={tp.id} className="inline-flex items-center gap-1.5 rounded-full bg-paper/70 px-3 py-1.5 text-[0.85rem] font-bold text-slate ring-1 ring-line">
            <span aria-hidden className="leading-none">{tp.emoji}</span>
            {t.hi ? tp.title.hi : tp.title.en}
            <span className="font-mono text-[0.68rem] font-normal text-muted">{tp.days.length}</span>
          </li>
        ))}
      </ul>

      {/* Fizz sits on the band, like the poster */}
      <div className="relative mt-auto flex shrink justify-end">
        <div className="relative z-0 -mb-14 mr-2">
          <Fizz width={140} priority className="relative" />
        </div>
      </div>
      <QuoteBand className="relative z-10 shrink-0">{t("Stop feeling behind. Shorter than a chai break.", "अब पीछे नहीं रहना. चाय ब्रेक से भी छोटा.")}</QuoteBand>

      <div className="relative mt-5 shrink-0">
        <Button className="cta-nudge" onClick={() => setSheet(true)} disabled={!ready}>
          {t("Let's start", "चलिए शुरू करें")}
        </Button>
        {ready && !sheet && <Pointer className="right-8 -top-[3.6rem]" side="above" />}
      </div>

      {sheet && (
        <div className="fixed inset-0 z-50 flex items-end justify-center" role="dialog" aria-modal="true" aria-labelledby="sheet-title">
          <button aria-label="Close" className="fade-in absolute inset-0 bg-navy/45" onClick={() => setSheet(false)} />
          <form onSubmit={start} className="sheet relative w-full max-w-md rounded-t-3xl border-t-2 border-slate bg-beige px-6 pt-3 pb-7">
            <div aria-hidden className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-slate/25" />
            <h2 id="sheet-title" className="headline text-[1.7rem]">
              {t.hi ? (
                <>
                  नमस्ते! फ़िज़ आपको <Accent>क्या बुलाए?</Accent>
                </>
              ) : (
                <>
                  Hi! What should Fizz <Accent>call you?</Accent>
                </>
              )}
            </h2>
            <p className="mt-1 text-sm text-muted">{t("No passwords, no sign-up. That's it.", "न पासवर्ड, न साइन अप. बस इतना ही.")}</p>
            <label className="label mt-4 block text-[0.65rem] text-muted">
              {t("First name", "आपका नाम")}
              <input ref={nameRef} required autoComplete="given-name" maxLength={30} value={name} onChange={(e) => setName(e.target.value)} placeholder={t("Riya", "सुनीता")} className={input} />
            </label>
            <p className="label mt-5 mb-2 text-[0.65rem] text-muted">{t("Fizz speaks in", "फ़िज़ किस भाषा में बोले")}</p>
            <LangChoice
              value={lang}
              onChange={(l) => {
                setLang(l);
                setVoiceLang(l);
              }}
            />
            <Button type="submit" className="mt-5" disabled={!name.trim() || !lang}>
              {t("Let's go", "चलिए")}
            </Button>
          </form>
        </div>
      )}
    </Screen>
  );
}
