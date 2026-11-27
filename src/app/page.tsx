"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Chip, Orbit } from "@/components/Depth";
import { Fizz } from "@/components/Fizz";
import { Stage, Still } from "@/components/Model";
import { LangChoice, LangToggle } from "@/components/Lang";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Accent, Badge, Button, Headline, Logo, QuoteBand, Screen } from "@/components/ui";
import { COURSE } from "@/lib/course";
import { createProfile, load } from "@/lib/progress";
import { getVoiceLang, setVoiceLang, type VoiceLang } from "@/lib/voice";

// the real tech terms from the course, scrolling past like a street sign
const TERMS = COURSE.days.flatMap((d) => (d.tech ? [d.tech.term] : []));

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
          note="14 days, 3 minutes each. One AI idea, one tiny task, one real-world mission."
          extras={["chip", "coin", "bubble"]}
        />
      }
    >
      <header className="flex shrink-0 items-start justify-between">
        <div className="flex items-center gap-1">
          <Logo href="/" />
          <LangToggle />
          <ThemeToggle />
        </div>
        <Badge value="3" label="Min daily" size={84} className="stamp-in mt-1" />
      </header>

      <Headline size="xl" className="mt-1 !text-[2.75rem]">
        You&apos;re not the only one <Accent>stuck.</Accent>
      </Headline>
      <p className="mt-3 text-lg leading-snug text-muted">
        But you might be the only one who says it.
      </p>

      {/* what's inside: 14 days, 3 minutes, real tech terms */}
      <ul className="stagger mt-4 flex flex-wrap gap-2" aria-label="What you get">
        <li className="chip3d coral">14 days</li>
        <li className="chip3d">1 tiny mission a day</li>
        <li className="chip3d band">real AI terms</li>
        <li className="chip3d">🔊 English + हिंदी</li>
      </ul>
      <div className="marquee-stage -mx-6 mt-4 overflow-hidden py-2" aria-label={`You'll learn: ${TERMS.join(", ")}`}>
        <div className="marquee-tilt">
          <div aria-hidden className="marquee-track">
            {[...TERMS, ...TERMS].map((t, i) => (
              <span key={i} className={`chip3d !text-[0.72rem] ${i % 3 === 0 ? "coral" : i % 3 === 1 ? "" : "band"}`}>
                {t}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* hero: big Fizz behind the band, like the poster, with ideas orbiting in 3D */}
      <div className="relative mt-auto flex min-h-0 shrink justify-end">
        {/* Blender-made props floating beside Fizz */}
        <span className="float-y pointer-events-none absolute top-0 left-0 z-0" style={{ animationDelay: "-2s" }}>
          <Still name="chip" size={64} />
        </span>
        <span className="float-y pointer-events-none absolute top-20 left-20 z-0" style={{ animationDelay: "-4s" }}>
          <Still name="bubble" size={48} />
        </span>
        <div className="relative z-0 -mb-16 mr-1">
          <Orbit
            radius={125}
            centerY="42%"
            items={[<Chip key="a" className="coral">AI</Chip>, <Chip key="b">{"</>"}</Chip>, <Chip key="c" className="band">✦ prompt</Chip>, <Chip key="d">tokens</Chip>]}
          >
            <Fizz width={190} priority bubbles className="relative" />
          </Orbit>
        </div>
      </div>
      <QuoteBand className="relative z-10 shrink-0">3 minutes a day to stop feeling behind on AI. Shorter than the lift.</QuoteBand>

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
