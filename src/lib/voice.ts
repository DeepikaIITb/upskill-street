import { useEffect, useState } from "react";

/**
 * Fizz's voice: pre-recorded clips in public/audio (English) and public/audio/hi (Hindi),
 * made by scripts/make-voice.py.
 * voice.json says what each clip says (so an edited card never plays stale audio),
 * how long it is, and a loudness track that moves Fizz's mouth in time with the words.
 */

/** text = the English slide text it was recorded from (the freshness check); said = the words actually
 *  spoken when that differs (Hindi); lead = seconds of sound effect before the voice starts */
export type Clip = { text: string; said?: string; dur: number; lead?: number; env: string };
export type VoiceManifest = { fps: number; beat?: string; clips: Record<string, Clip> };

export type VoiceLang = "en" | "hi";
export const VOICE_LANGS: Record<VoiceLang, { short: string; name: string }> = {
  en: { short: "EN", name: "English" },
  hi: { short: "हिं", name: "Hindi" },
};
const DIR: Record<VoiceLang, string> = { en: "/audio/", hi: "/audio/hi/" };

const manifests: Partial<Record<VoiceLang, Promise<VoiceManifest | null>>> = {};

/** Both languages' clips are keyed and checked by the slide's English text, so a card edited
 *  after recording stays silent in either language instead of playing stale words. */
export function loadVoice(lang: VoiceLang = "en"): Promise<VoiceManifest | null> {
  manifests[lang] ??= fetch(`${DIR[lang]}voice.json`)
    .then((r) => (r.ok ? (r.json() as Promise<VoiceManifest>) : null))
    .catch(() => null);
  return manifests[lang]!;
}

export function clipUrl(lang: VoiceLang, key: string) {
  return `${DIR[lang]}${key}.mp3`;
}

const LANG_KEY = "us:voice-lang";
const LANG_EVENT = "us:lang";

/** the learner's own pick (asked when they join), or null if they haven't chosen yet */
export function getVoiceLang(): VoiceLang | null {
  try {
    const v = localStorage.getItem(LANG_KEY);
    return v === "en" || v === "hi" ? v : null;
  } catch {
    return null;
  }
}

/** one setting for the whole app: every screen listening via useVoiceLang() updates at once */
export function setVoiceLang(lang: VoiceLang) {
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch {
    /* private mode: works until the tab closes */
  }
  window.dispatchEvent(new CustomEvent(LANG_EVENT, { detail: lang }));
}

/** [chosen language or null, ready]. ready=false until read from the phone (avoids a flash on first paint) */
export function useVoiceLang(): [VoiceLang | null, boolean] {
  const [lang, setLang] = useState<VoiceLang | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const sync = () => {
      const l = getVoiceLang();
      setLang(l);
      // right fonts, screen-reader voice and the poster palette for the language; with no pick yet, keep the one set before paint
      if (l) document.documentElement.lang = l;
    };
    sync();
    setReady(true);
    const on = sync;
    window.addEventListener(LANG_EVENT, on);
    window.addEventListener("storage", on);
    return () => {
      window.removeEventListener(LANG_EVENT, on);
      window.removeEventListener("storage", on);
    };
  }, []);
  return [lang, ready];
}

/** mouth opening (0.12 closed .. 1 wide) at a moment in a clip */
export function mouthAt(clip: Clip, fps: number, seconds: number): number {
  const level = Number(clip.env[Math.floor(seconds * fps)] ?? 0);
  return 0.12 + (0.88 * level) / 9;
}

const CC_KEY = "us:captions";

/** transcript under the story: on unless switched off */
export function captionsPref(): boolean {
  try {
    return localStorage.getItem(CC_KEY) !== "off";
  } catch {
    return true;
  }
}

export function setCaptionsPref(on: boolean) {
  try {
    localStorage.setItem(CC_KEY, on ? "on" : "off");
  } catch {
    /* private mode */
  }
}

const KEY = "us:sound";

export function soundPref(): boolean {
  try {
    return localStorage.getItem(KEY) !== "off";
  } catch {
    return true;
  }
}

export function setSoundPref(on: boolean) {
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch {
    /* private mode: just don't remember */
  }
}

/** Must match join_sentences() in scripts/make-voice.py. */
export function joinSentences(...parts: string[]): string {
  return parts
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => (/[.!?]$/.test(p) ? p : `${p}.`))
    .join(" ");
}

/** word of the day narration (must match slides() in scripts/make-voice.py) */
export function techScript(t: { term: string; full: string; body: string }): string {
  return joinSentences("Word of the day", t.term, `That means: ${t.full}`, t.body);
}

/** the key of a day's word-of-the-day clip: it comes right after the idea cards */
export function techKey(day: number, cardCount: number) {
  return `d${day}-${cardCount + 1}`;
}
