/**
 * Fizz's voice: pre-recorded clips in public/audio (English) and public/audio/hi (Hindi),
 * made by scripts/make-voice.py.
 * voice.json says what each clip says (so an edited card never plays stale audio),
 * how long it is, and a loudness track that moves Fizz's mouth in time with the words.
 */

export type Clip = { text: string; dur: number; env: string };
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

/** saved choice, else Hindi if the phone is set to Hindi, else English */
export function voiceLangPref(): VoiceLang {
  try {
    const v = localStorage.getItem(LANG_KEY);
    if (v === "en" || v === "hi") return v;
    return navigator.language.toLowerCase().startsWith("hi") ? "hi" : "en";
  } catch {
    return "en";
  }
}

export function setVoiceLangPref(lang: VoiceLang) {
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch {
    /* private mode */
  }
}

/** mouth opening (0.12 closed .. 1 wide) at a moment in a clip */
export function mouthAt(clip: Clip, fps: number, seconds: number): number {
  const level = Number(clip.env[Math.floor(seconds * fps)] ?? 0);
  return 0.12 + (0.88 * level) / 9;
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
