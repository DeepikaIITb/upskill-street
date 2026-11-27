/**
 * Fizz's voice: pre-recorded clips in public/audio, made by scripts/make-voice.py.
 * voice.json says what each clip says (so an edited card never plays stale audio),
 * how long it is, and a loudness track that moves Fizz's mouth in time with the words.
 */

export type Clip = { text: string; dur: number; env: string };
export type VoiceManifest = { fps: number; beat?: string; clips: Record<string, Clip> };

let manifest: Promise<VoiceManifest | null> | null = null;

export function loadVoice(): Promise<VoiceManifest | null> {
  manifest ??= fetch("/audio/voice.json")
    .then((r) => (r.ok ? (r.json() as Promise<VoiceManifest>) : null))
    .catch(() => null);
  return manifest;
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
