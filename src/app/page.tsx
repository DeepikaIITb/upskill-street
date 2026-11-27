"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Fizz } from "@/components/Fizz";
import { Stage } from "@/components/Model";
import { SkillPromise } from "@/components/Skills";
import { LangChoice, LangToggle } from "@/components/Lang";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Accent, Button, Headline, Logo, QuoteBand, Screen } from "@/components/ui";
import { createProfile, load } from "@/lib/progress";
import { getVoiceLang, setVoiceLang, type VoiceLang } from "@/lib/voice";

const input =
  "mt-1.5 h-13 w-full rounded-xl border-2 border-slate bg-paper px-4 text-lg font-sans font-normal normal-case tracking-normal text-slate placeholder:text-muted focus:outline-none focus:ring-4 focus:ring-coral/40";

export default function Welcome() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [flat, setFlat] = useState("");
  const [ready, setReady] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [lang, setLang] = useState<VoiceLang | null>(null);
  const nameRef = useRef<HTMLInputElement>(null);

  // already joined on this phone? straight to Today
  useEffect(() => {
    if (load().profile) router.replace("/today");
    else {
      setLang(getVoiceLang());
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
    createProfile(name, flat);
    router.push("/today");
  }

  return (
    <Screen
      stage={
        <Stage
          model="sign"
          kicker="Welcome to"
          title={
            <>
              Upskill <Accent>Street.</Accent>
            </>
          }
          note="14 days, 3 minutes each. By the end you'll use AI for real everyday jobs, and know when not to."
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
        You&apos;re not the only one <Accent>stuck.</Accent>
      </Headline>
      <p className="mt-3 text-lg leading-snug text-muted">
        3 minutes a day for 14 days. In English or हिंदी.
      </p>

      {/* the promise: what you'll be able to do in 14 days */}
      <SkillPromise className="rise-in mt-4 shrink-0" />

      {/* Fizz sits on the band, like the poster */}
      <div className="relative mt-auto flex shrink justify-end">
        <div className="relative z-0 -mb-14 mr-2">
          <Fizz width={140} priority className="relative" />
        </div>
      </div>
      <QuoteBand className="relative z-10 shrink-0">Stop feeling behind on AI. Shorter than the lift.</QuoteBand>

      <Button className="mt-5 shrink-0" onClick={() => setSheet(true)} disabled={!ready}>
        Start Day 1
      </Button>

      {sheet && (
        <div className="fixed inset-0 z-50 flex items-end justify-center" role="dialog" aria-modal="true" aria-labelledby="sheet-title">
          <button aria-label="Close" className="fade-in absolute inset-0 bg-navy/45" onClick={() => setSheet(false)} />
          <form onSubmit={start} className="sheet relative w-full max-w-md rounded-t-3xl border-t-2 border-slate bg-beige px-6 pt-3 pb-7">
            <div aria-hidden className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-slate/25" />
            <h2 id="sheet-title" className="headline text-[1.7rem]">
              Hi! What should Fizz <Accent>call you?</Accent>
            </h2>
            <p className="mt-1 text-sm text-muted">No passwords, no sign-up. That&apos;s it.</p>
            <div className="mt-4 grid grid-cols-[1fr_7rem] gap-2.5">
              <label className="label text-[0.65rem] text-muted">
                First name
                <input ref={nameRef} required autoComplete="given-name" maxLength={30} value={name} onChange={(e) => setName(e.target.value)} placeholder="Riya" className={input} />
              </label>
              <label className="label text-[0.65rem] text-muted">
                Flat (optional)
                <input maxLength={12} value={flat} onChange={(e) => setFlat(e.target.value)} placeholder="B-402" className={input} />
              </label>
            </div>
            <p className="label mt-5 mb-2 text-[0.65rem] text-muted">Fizz speaks in</p>
            <LangChoice value={lang} onChange={setLang} />
            <Button type="submit" className="mt-5" disabled={!name.trim() || !lang}>
              Let&apos;s go
            </Button>
          </form>
        </div>
      )}
    </Screen>
  );
}
