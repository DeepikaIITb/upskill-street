"use client";

import { setVoiceLang, useVoiceLang, VOICE_LANGS, type VoiceLang } from "@/lib/voice";

/**
 * The one language setting: which language Fizz speaks (and the transcript is written in).
 * Asked once when you join; this round button in the top bar switches it on any screen.
 */
export function LangToggle() {
  const [lang, ready] = useVoiceLang();
  const now: VoiceLang = lang ?? "en";
  const other: VoiceLang = now === "hi" ? "en" : "hi";
  return (
    <button
      type="button"
      onClick={() => setVoiceLang(other)}
      aria-label={`Language: ${VOICE_LANGS[now].name}. Switch to ${VOICE_LANGS[other].name}`}
      title={now === "hi" ? "Switch to English" : "हिंदी में बदलें"}
      className="grid h-11 w-11 shrink-0 place-items-center rounded-full border-2 border-line font-mono font-bold text-slate transition-transform active:scale-90 sm:flex sm:w-auto sm:gap-0.5 sm:p-1"
    >
      {ready && (
        <>
          {/* phones: just the current language, the top bar has no room */}
          <span className={`sm:hidden ${now === "hi" ? "text-[0.95rem]" : "text-[0.78rem]"}`}>{VOICE_LANGS[now].short}</span>
          {/* wider screens: both options, the current one filled in, so it's obviously the language switch */}
          {(["en", "hi"] as const).map((l) => (
            <span
              key={l}
              aria-hidden
              className={`hidden h-full items-center rounded-full px-2.5 sm:flex ${l === "hi" ? "text-[0.9rem]" : "text-[0.75rem]"} ${l === now ? "bg-slate text-beige" : "text-muted"}`}
            >
              {l === "hi" ? "हिंदी" : "EN"}
            </span>
          ))}
        </>
      )}
    </button>
  );
}

const OPTIONS: { lang: VoiceLang; title: string; sub: string }[] = [
  { lang: "en", title: "English", sub: "Fizz speaks English" },
  { lang: "hi", title: "हिंदी", sub: "Fizz हिंदी में बोलेगा" },
];

/** two big buttons: English / हिंदी */
export function LangChoice({ value, onChange }: { value: VoiceLang | null; onChange: (l: VoiceLang) => void }) {
  return (
    <div role="radiogroup" aria-label="Fizz's language" className="grid grid-cols-2 gap-2.5">
      {OPTIONS.map((o) => {
        const on = value === o.lang;
        return (
          <button
            key={o.lang}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.lang)}
            className={`squish flex min-h-16 flex-col items-start justify-center rounded-2xl border-2 border-slate px-4 py-2.5 text-left transition-colors ${on ? "bg-slate text-beige shadow-sticker" : "bg-paper text-slate"}`}
          >
            <span className="flex w-full items-center justify-between">
              <span className={`font-bold ${o.lang === "hi" ? "text-[1.3rem]" : "text-[1.15rem]"}`}>{o.title}</span>
              <span aria-hidden className={`grid h-5 w-5 place-items-center rounded-full border-2 text-[0.7rem] ${on ? "border-coral bg-coral text-white" : "border-slate/40"}`}>
                {on ? "✓" : ""}
              </span>
            </span>
            <span className={`text-[0.78rem] ${on ? "opacity-80" : "text-muted"}`}>{o.sub}</span>
          </button>
        );
      })}
    </div>
  );
}

/** asked once, for people who joined before the language choice existed */
export function LangSheet() {
  const [lang, ready] = useVoiceLang();
  if (!ready || lang) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" role="dialog" aria-modal="true" aria-labelledby="lang-title">
      <div className="fade-in absolute inset-0 bg-navy/45" />
      <div className="sheet relative w-full max-w-md rounded-t-3xl border-t-2 border-slate bg-beige px-6 pt-3 pb-7">
        <div aria-hidden className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-slate/25" />
        <h2 id="lang-title" className="headline text-[1.7rem]">
          Fizz can talk in <span className="text-coral-ink">two languages.</span>
        </h2>
        <p className="mt-1 mb-4 text-sm text-muted">Pick one for the stories and the transcript. You can switch any time with the button at the top.</p>
        <LangChoice value={null} onChange={setVoiceLang} />
      </div>
    </div>
  );
}
