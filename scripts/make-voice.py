"""
Records Fizz's voice for every story slide (cover, each idea card, end) of all 14 days,
plus the quiet background beat. Everything is made on this computer: the voice is Kokoro
(open-source, Apache 2.0) for English and Piper's Indian Hindi voice for Hindi; the sound effects and beat are synthesised here, so there
is nothing to license and no online voice service involved.

    pip install kokoro-onnx piper-tts soundfile numpy     (ffmpeg must be installed too)
    python scripts/make-voice.py                (English and Hindi)
    python scripts/make-voice.py en             (just one language)

The first run downloads the voice model (about 120 MB) into scripts/.voice-model/.
Run it again after editing content/course.json. Only slides whose text changed are re-recorded.
Slides containing "TODO" are skipped (they play silently).

Hindi: the words come from content/voice-hi.json, where every slide has the exact English it
translates ("en") next to the Hindi line ("hi"). If a card's English changes, that Hindi clip is
skipped (silent in Hindi mode) until someone updates the translation. Hindi lines must be pure
Devanagari: the Hindi voice reads Latin letters badly, so write English words as एआई, प्रॉम्प्ट etc.

Writes:
  public/audio/<key>.mp3     one clip per slide (key = d<day>-<slide>, or "end").
  public/audio/hi/<key>.mp3  the same slides in Hindi, plus public/audio/hi/voice.json
                             Cover clips open with a can "pssht", other slides with a bubble pop.
  public/audio/beat.mp3      soft lo-fi loop played quietly under the story
  public/audio/voice.json    what each clip says, its length, and a loudness track
                             (20 steps a second, digits 0-9) that moves Fizz's mouth
"""

import json
import re
import subprocess
import tempfile
import urllib.request
from pathlib import Path

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

# language -> (engine, voice, speed, phonemizer language, output folder under public/audio)
# Hindi uses Piper's Priyamvada voice: it was trained on Indian Hindi speech, so it keeps त and ट apart
# (Kokoro's Hindi voice softened ट into त). For speed, Piper's length_scale > 1 means slower.
LANGS = {
    "en": ("kokoro", "af_bella", 1.05, "en-us", ""),
    "hi": ("piper", "hi_IN-priyamvada-medium", 1.08, "hi", "hi"),
}
PIPER_URL = "https://huggingface.co/rhasspy/piper-voices/resolve/main/"
FPS = 20
SR = 24000

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "audio"
HINDI = ROOT / "content" / "voice-hi.json"
MODEL_DIR = Path(__file__).resolve().parent / ".voice-model"
MODEL_URL = "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/"
MODEL_FILES = ["kokoro-v1.0.int8.onnx", "voices-v1.0.bin"]
END_LINE = "That's the idea. Your turn! Tap the button below."
LATIN = re.compile("[A-Za-z]")

EMOJI = re.compile("[\U0001F000-\U0001FAFF☀-➿️‍]")
rng = np.random.default_rng(7)  # fixed seed: same sounds every run


# ---------- text (must match script() in src/components/know/Know.tsx) ----------

def join_sentences(*parts: str) -> str:
    out = []
    for p in parts:
        p = p.strip()
        if p:
            out.append(p if re.search(r"[.!?]$", p) else p + ".")
    return " ".join(out)


def slides(course):
    for d in course["days"]:
        n = d["day"]
        # the title only (must match script() in Know.tsx): lessons are numbered by their place on a path
        yield f"d{n}-0", join_sentences(d["title"])
        for k, c in enumerate(d["cards"], start=1):
            yield f"d{n}-{k}", join_sentences(c["heading"], c["body"])
        if d.get("tech"):
            # "Word of the day" slide comes right after the cards (must match script() in Know.tsx)
            k = len(d["cards"]) + 1
            t = d["tech"]
            yield f"d{n}-{k}", join_sentences("Word of the day", t["term"], f"That means: {t['full']}", t["body"])
    yield "end", END_LINE


# ---------- sound effects ----------

def t(sec):
    return np.arange(int(sec * SR)) / SR


def lowpass(x, cutoff):
    a = np.exp(-2 * np.pi * cutoff / SR)
    y = np.zeros_like(x)
    acc = 0.0
    for i, v in enumerate(x):
        acc = (1 - a) * v + a * acc
        y[i] = acc
    return y


def pop():
    """a bubble pop: a quick upward chirp"""
    tt = t(0.09)
    f = 380 + 1500 * (tt / tt[-1]) ** 1.6
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 45)
    return 0.35 * x


def pssht():
    """a can opening: a click, a hiss, then a few small bubbles"""
    click = np.zeros(int(0.012 * SR))
    click[: len(click)] = rng.standard_normal(len(click)) * np.exp(-np.arange(len(click)) / 40)
    tt = t(0.55)
    noise = rng.standard_normal(len(tt))
    hiss = (noise - lowpass(noise, 2500)) * np.exp(-tt * 6) * np.minimum(1, tt * 60)
    x = np.concatenate([click * 0.6, hiss * 0.5])
    for k, at in enumerate([0.22, 0.31, 0.38, 0.47, 0.52]):  # fizz bubbles
        b = pop() * (0.25 - k * 0.03)
        s = int(at * SR)
        x[s : s + len(b)] += b[: len(x) - s]
    return 0.8 * x / np.max(np.abs(x))


def to_mp3(samples, path, bitrate="64k"):
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as f:
        wav = f.name
    sf.write(wav, samples.astype(np.float32), SR)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", wav, "-ac", "1", "-b:a", bitrate, str(path)], check=True)
    Path(wav).unlink()


# ---------- background beat ----------

def beat():
    """8 bars of soft lo-fi at 84 bpm: warm electric-piano chords, gentle kick, snare, swung hats, vinyl hiss.
    Rendered with one extra bar whose tail is folded back onto the start, so the loop is seamless."""
    bpm, bars = 84, 8
    beat_s = 60 / bpm
    total = int(bars * 4 * beat_s * SR)
    mix = np.zeros(total + int(4 * beat_s * SR))

    def add(x, at_s):
        s = int(at_s * SR)
        mix[s : s + len(x)] += x[: len(mix) - s]

    def keys(freqs, dur):
        tt = t(dur)
        x = sum(np.sin(2 * np.pi * f * tt) + 0.25 * np.sin(4 * np.pi * f * tt) for f in freqs)
        env = np.minimum(1, tt * 30) * np.exp(-tt * 0.9)
        return 0.06 * x * env * (1 + 0.15 * np.sin(2 * np.pi * 4.5 * tt))  # slow tremolo

    def kick():
        tt = t(0.35)
        f = 45 + 90 * np.exp(-tt * 30)
        return 0.55 * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 9)

    def snare():
        tt = t(0.22)
        n = rng.standard_normal(len(tt))
        return 0.16 * (lowpass(n, 3500) + 0.3 * np.sin(2 * np.pi * 190 * tt)) * np.exp(-tt * 18)

    def hat(level):
        tt = t(0.05)
        n = rng.standard_normal(len(tt))
        return level * (n - lowpass(n, 6000)) * np.exp(-tt * 80)

    hz = lambda m: 440 * 2 ** ((m - 69) / 12)  # noqa: E731
    chords = [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59]]  # Fmaj7 Em7 Dm7 Cmaj7
    for bar in range(bars + 1):
        b0 = bar * 4 * beat_s
        if bar % 2 == 0:
            ch = chords[(bar // 2) % 4]
            add(keys([hz(m) for m in ch], 8 * beat_s), b0)
            add(0.5 * keys([hz(ch[0] - 12)], 8 * beat_s), b0)
        for q in range(4):
            at = b0 + q * beat_s
            if q in (0, 2) or (q == 3 and bar % 2):
                add(kick(), at if q != 3 else at + beat_s / 2)
            if q in (1, 3):
                add(snare(), at)
            add(hat(0.05), at)
            add(hat(0.03), at + beat_s * 0.58)  # swung off-beat
    loop = mix[:total].copy()
    loop[: len(mix) - total] += mix[total:]  # fold the tail onto the start
    loop += 0.004 * lowpass(rng.standard_normal(total), 3000)  # vinyl hiss
    loop = lowpass(loop, 5000)
    return 0.9 * loop / np.max(np.abs(loop))


# ---------- voice ----------

def model():
    MODEL_DIR.mkdir(exist_ok=True)
    for f in MODEL_FILES:
        if not (MODEL_DIR / f).exists():
            print("downloading", f)
            urllib.request.urlretrieve(MODEL_URL + f, MODEL_DIR / f)
    return Kokoro(str(MODEL_DIR / MODEL_FILES[0]), str(MODEL_DIR / MODEL_FILES[1]))


def loudness(voice: np.ndarray, lead: float) -> str:
    """mouth track: closed during the sound effect, then follows the voice"""
    step = SR // FPS
    frames = len(voice) // step
    rms = np.sqrt(np.mean(voice[: frames * step].reshape(frames, step) ** 2, axis=1))
    top = np.percentile(rms, 95) or 1.0
    levels = np.clip(np.round(rms / top * 9), 0, 9).astype(int)
    return "0" * round(lead * FPS) + "".join(map(str, levels))


def lines(lang, course):
    """(key, English slide text, what to actually say). The English text is what the app checks against."""
    if lang == "en":
        for key, text in slides(course):
            yield key, text, text
        return
    tr = json.loads(HINDI.read_text(encoding="utf-8"))["slides"] if HINDI.exists() else {}
    for key, text in slides(course):
        if "TODO" in text:
            yield key, text, text  # skipped below
            continue
        entry = tr.get(key)
        if not entry:
            print(f"  [{lang}] no translation yet:", key)
        elif entry["en"] != text:
            print(f"  [{lang}] translation out of date (English changed):", key)
        elif LATIN.search(entry["hi"]):
            print(f"  [{lang}] has Latin letters, write them in Devanagari:", key)
        else:
            yield key, text, entry["hi"]


def piper_voice(name):
    """download (once) and load a Piper voice: pip install piper-tts"""
    from piper import PiperVoice

    folder = MODEL_DIR / "piper"
    folder.mkdir(parents=True, exist_ok=True)
    lang_code = name.split("-")[0]  # hi_IN
    for ext in (".onnx", ".onnx.json"):
        f = folder / f"{name}{ext}"
        if not f.exists():
            print("downloading", f.name)
            urllib.request.urlretrieve(f"{PIPER_URL}{lang_code.split('_')[0]}/{lang_code}/{name.split('-')[1]}/{name.split('-')[2]}/{name}{ext}", f)
    return PiperVoice.load(str(folder / f"{name}.onnx"))


def piper_say(pv, text, length):
    """Piper speaks sentence by sentence; join them with a short pause and resample to SR"""
    from piper import SynthesisConfig

    parts, sr = [], SR
    for chunk in pv.synthesize(text, SynthesisConfig(length_scale=length)):
        sr = chunk.sample_rate
        parts += [chunk.audio_float_array, np.zeros(int(0.22 * sr), dtype=np.float32)]
    audio = np.concatenate(parts[:-1]) if parts else np.zeros(1, dtype=np.float32)
    x = np.linspace(0, len(audio) - 1, int(len(audio) * SR / sr))
    audio = np.interp(x, np.arange(len(audio)), audio).astype(np.float32)
    return 0.8 * audio / (np.max(np.abs(audio)) or 1.0)  # about as loud as the English clips


def record(lang, course, k):
    engine, voice_name, speed, phon, sub = LANGS[lang]
    style = f"{engine}:{voice_name}:{speed}:sfx1"  # change to force a full re-record
    out = OUT / sub if sub else OUT
    manifest = out / "voice.json"
    out.mkdir(parents=True, exist_ok=True)
    old = json.loads(manifest.read_text(encoding="utf-8")) if manifest.exists() else {"clips": {}}
    fresh = old.get("style") != style
    open_fx, pop_fx = pssht(), pop()
    clips = {}
    for key, text, say in lines(lang, course):
        mp3 = out / f"{key}.mp3"
        if "TODO" in text:
            mp3.unlink(missing_ok=True)
            print(f"  [{lang}] skip (TODO)", key)
            continue
        prev = old["clips"].get(key)
        if prev and prev["text"] == text and prev.get("said", text) == say and not fresh and mp3.exists():
            clips[key] = prev
            continue
        spoken = re.sub(r"\s+", " ", EMOJI.sub("", say)).strip()
        if engine == "piper":
            k = k if isinstance(k, dict) else {}
            k.setdefault(voice_name, piper_voice(voice_name))
            voice = piper_say(k[voice_name], spoken, speed)
        else:
            kk = k.get("kokoro") if isinstance(k, dict) else k
            kk = kk or model()
            k = {**(k if isinstance(k, dict) else {}), "kokoro": kk}
            voice, sr = kk.create(spoken, voice=voice_name, speed=speed, lang=phon)
            assert sr == SR
        fx = open_fx if key.endswith("-0") else pop_fx
        gap = np.zeros(int(0.18 * SR))
        lead = (len(fx) + len(gap)) / SR
        audio = np.concatenate([fx, gap, voice, np.zeros(int(0.1 * SR))])
        to_mp3(audio, mp3)
        # lead = when the voice starts (after the sound effect); the app's transcript keys off it
        clips[key] = {"text": text, "dur": round(len(audio) / SR, 2), "lead": round(lead, 3), "env": loudness(voice, lead)}
        if say != text:
            clips[key]["said"] = say
        print(f"  [{lang}] recorded", key, f"{clips[key]['dur']}s")
    for f in out.glob("d*.mp3"):  # clips for slides that no longer exist
        if f.stem not in clips:
            f.unlink()
    if lang == "en" and (fresh or not (OUT / "beat.mp3").exists()):
        to_mp3(beat() * 0.14, OUT / "beat.mp3", "48k")  # quiet on purpose: it sits under the voice
        print("made beat.mp3")
    # every language shares the one beat at /audio/beat.mp3
    manifest.write_text(json.dumps({"style": style, "fps": FPS, "beat": "beat.mp3", "clips": clips}, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{lang}: {len(clips)} clips in {manifest.relative_to(ROOT)}")
    return k


def main():
    import sys

    course = json.loads((ROOT / "content" / "course.json").read_text(encoding="utf-8"))
    want = [a for a in sys.argv[1:] if a in LANGS] or list(LANGS)
    k = None
    for lang in want:
        k = record(lang, course, k)


main()
