"use client";

import { useEffect, useRef, useState } from "react";
import { Fizz } from "@/components/Fizz";
import { Pointer } from "@/components/Pointer";
import { useT } from "@/lib/i18n";

/**
 * "What is a prompt, and where does it go?" shown by doing, not by definition.
 * A pretend AI chat: the hand points at the typing box → you pick (or type) something to ask →
 * the hand points at send → your message appears, labelled "this is the prompt" → AI replies →
 * a short wrap-up names where this box lives in real apps.
 */

type Ask = { en: string; hi: string; replyEn: string; replyHi: string };
const ASKS: Ask[] = [
  {
    en: "Suggest 3 easy dinners for tonight",
    hi: "रात के खाने के 3 आसान सुझाव दो",
    replyEn: "1. Moong dal khichdi 🍚\n2. Vegetable poha\n3. Tomato onion upma\nAll ready in 20 minutes.",
    replyHi: "1. मूंग दाल खिचड़ी 🍚\n2. सब्ज़ी वाला पोहा\n3. टमाटर प्याज़ उपमा\nतीनों 20 मिनट में बन जाएँगे.",
  },
  {
    en: "Write a sweet birthday wish for my grandson",
    hi: "पोते के जन्मदिन पर प्यारा सा मैसेज लिखो",
    replyEn: "Happy birthday, my dear! 🎂 Study well, laugh a lot, and keep shining. Lots of love and blessings ❤️",
    replyHi: "जन्मदिन मुबारक हो मेरे राजा! 🎂 ख़ूब पढ़ो, ख़ूब हँसो, और ऐसे ही चमकते रहो. ढेर सारा प्यार और आशीर्वाद ❤️",
  },
  {
    en: "3 ways to cut the electricity bill",
    hi: "बिजली का बिल कम करने के 3 तरीक़े बताओ",
    replyEn: "1. Switch off fans and lights in empty rooms\n2. Open the fridge door less often\n3. Replace old bulbs with LED",
    replyHi: "1. ख़ाली कमरे में पंखा और लाइट बंद रखें\n2. फ़्रिज का दरवाज़ा कम खोलें\n3. पुराने बल्ब की जगह LED लगाएँ",
  },
];

type Phase = "box" | "pick" | "send" | "reply" | "done";

/** a greeting gets a greeting back; anything else gets an honest "a real app will answer this" */
const GREETING = /^(नमस्ते|नमस्कार|राम राम|जय श्री कृष्ण|हेलो|हैलो|हाय|hi|hii+|hello|hey|namaste|good morning|गुड मॉर्निंग)[\s!.,🙏]*$/i;
function pretendReply(q: string, t: (en: string, hi: string) => string) {
  if (GREETING.test(q.trim())) return t("Namaste! 🙏 What can I help you with today?", "नमस्ते! 🙏 बताइए, आज मैं आपकी क्या मदद करूँ?");
  return t("Got it! A real AI app will give you a full answer to this. 🙂", "ठीक है! असली AI app में इसका पूरा जवाब मिलेगा. 🙂");
}

/** the phone's own speech-to-text, where the browser has it (Chrome on Android does) */
type Recognition = { lang: string; interimResults: boolean; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onend: (() => void) | null; onerror: (() => void) | null; start: () => void };
function makeRecognition(): Recognition | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
  const C = w.SpeechRecognition ?? w.webkitSpeechRecognition;
  return C ? new C() : null;
}

export function PromptDemo({ onEnd }: { onEnd: () => void }) {
  const t = useT();
  const [phase, setPhase] = useState<Phase>("box");
  const [text, setText] = useState("");
  const [sent, setSent] = useState<{ q: string; a: string } | null>(null);
  const [typingAi, setTypingAi] = useState(false);
  const [listening, setListening] = useState(false);
  const [micTip, setMicTip] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const chat = useRef<HTMLDivElement>(null);
  const typer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => () => void (typer.current && clearInterval(typer.current)), []);
  useEffect(() => {
    chat.current?.scrollTo({ top: chat.current.scrollHeight, behavior: "smooth" });
  }, [sent, typingAi]);

  /** a suggestion types itself into the box, letter by letter, like someone typing */
  const pick = (a: Ask) => {
    const full = t.hi ? a.hi : a.en;
    if (typer.current) clearInterval(typer.current);
    const chars = Array.from(full);
    let n = 0;
    typer.current = setInterval(() => {
      n = Math.min(chars.length, n + 2);
      setText(chars.slice(0, n).join(""));
      if (n >= chars.length) {
        clearInterval(typer.current!);
        setPhase("send");
      }
    }, 35);
  };

  const send = () => {
    const q = text.trim();
    if (!q) return;
    const known = ASKS.find((a) => a.hi === q || a.en === q);
    const a = known ? (t.hi ? known.replyHi : known.replyEn) : pretendReply(q, t);
    setSent({ q, a });
    setText("");
    input.current?.blur();
    setPhase("reply");
    setTypingAi(true);
    setTimeout(() => {
      setTypingAi(false);
      setTimeout(() => {
        setPhase("done");
        onEnd();
      }, 1400);
    }, 1300);
  };

  /** 🎤: speak the prompt. If this browser can't listen, say how it works in a real app instead. */
  const speak = () => {
    const r = makeRecognition();
    if (!r) {
      setMicTip(true);
      if (phase === "box") setPhase("pick");
      return;
    }
    r.lang = t.hi ? "hi-IN" : "en-IN";
    r.interimResults = true;
    r.onresult = (e) => {
      const said = Array.from(e.results).map((x) => x[0]?.transcript ?? "").join("");
      setText(said);
      if (said.trim()) setPhase("send");
    };
    r.onend = r.onerror = () => setListening(false);
    setListening(true);
    try {
      r.start();
    } catch {
      setListening(false);
      setMicTip(true);
    }
  };

  const fizzLine = micTip && phase !== "reply" && phase !== "done"
    ? t("In real AI apps, tap 🎤 and speak. Here, tap a line below or type.", "असली AI app में 🎤 दबाकर बोलिए. यहाँ नीचे की किसी लाइन पर टैप कीजिए या लिखिए.")
    : listening
      ? t("Listening… speak now.", "सुन रहे हैं… अब बोलिए.")
      : {
    box: t("See the box at the bottom? That's where you talk to AI. Tap it.", "नीचे वाला डिब्बा दिखा? यहीं AI से बात करते हैं. इस पर टैप कीजिए."),
    pick: t("What should we ask? Tap one, or type your own.", "क्या पूछें? किसी एक पर टैप कीजिए, या ख़ुद लिखिए."),
    send: t("Now press send ➤", "अब भेजने वाला बटन ➤ दबाइए"),
    reply: t("Look! What you sent is called a prompt.", "देखिए! आपने जो भेजा, उसी को प्रॉम्प्ट कहते हैं."),
    done: t("You just wrote your first prompt!", "आपने अभी अपना पहला प्रॉम्प्ट लिख दिया!"),
  }[phase];

  return (
    <section aria-label={t("Try it: send a prompt", "करके देखिए: प्रॉम्प्ट भेजिए")} className="flex min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 items-center gap-2.5">
        <Fizz width={58} mood={phase === "done" ? "happy" : "idle"} />
        <p key={phase} className="pop-in rounded-2xl rounded-bl-sm border-2 border-slate bg-paper px-3 py-2 text-[1.02rem] leading-snug font-semibold text-slate">
          {fizzLine}
        </p>
      </div>

      {/* the pretend phone */}
      <div className="relative mt-3 flex min-h-[21rem] flex-1 flex-col overflow-hidden rounded-3xl border-2 border-slate bg-[#F3EBDC] text-[#2F3E4C] shadow-sticker">
        <div className="flex shrink-0 items-center gap-2 border-b-2 border-slate/15 bg-white/60 px-4 py-2.5">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-[#2F3E4C] text-[0.95rem]">✨</span>
          <span className="font-bold">{t("AI chat", "AI चैट")}</span>
          <span className="ml-auto text-[0.75rem] text-[#4F5D6B]">ChatGPT · Gemini · Meta AI</span>
        </div>

        <div ref={chat} className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-3 py-3">
          {!sent && (
            <p className="m-auto max-w-[15rem] text-center text-[0.95rem] text-[#4F5D6B]">{t("Ask AI anything. Your message will appear here.", "AI से कुछ भी पूछिए. आपका मैसेज यहाँ दिखेगा.")}</p>
          )}
          {sent && (
            <>
              <div className="pop-in relative mt-7 ml-auto max-w-[82%]">
                {/* the whole point: label the message as the prompt */}
                <span className="pop-in label absolute -top-7 right-0 rounded-full bg-coral px-2.5 py-1 text-[0.68rem] whitespace-nowrap text-white shadow-stamp" style={{ animationDelay: "0.3s" }}>
                  {t("👇 This is the prompt", "👇 यही है प्रॉम्प्ट")}
                </span>
                <p className="target-glow rounded-2xl rounded-br-sm bg-[#D9F2C9] px-3 py-2 text-[1rem] leading-snug">{sent.q}</p>
              </div>
              {typingAi ? (
                <p className="flex w-16 gap-1 rounded-2xl rounded-bl-sm bg-white px-3 py-3" aria-label={t("AI is typing", "AI लिख रहा है")}>
                  {[0, 1, 2].map((i) => (
                    <span key={i} className="typing-dot h-2 w-2 rounded-full bg-[#4F5D6B]" style={{ animationDelay: `${i * 0.15}s` }} />
                  ))}
                </p>
              ) : (
                <div className="pop-in max-w-[85%]">
                  <span className="label mb-1 block text-[0.6rem] text-[#4F5D6B]">{t("AI's answer", "AI का जवाब")}</span>
                  <p className="rounded-2xl rounded-bl-sm bg-white px-3 py-2 text-[0.98rem] leading-snug whitespace-pre-line">{sent.a}</p>
                </div>
              )}
            </>
          )}
        </div>

        {/* suggestions: shown once the box is tapped */}
        {phase === "pick" && (
          <div className="rise-in flex shrink-0 flex-col gap-1.5 px-3 pb-2">
            {ASKS.map((a) => (
              <button key={a.en} type="button" onClick={() => pick(a)} className="squish rounded-xl border-2 border-slate bg-white px-3 py-2 text-left text-[0.98rem] font-semibold">
                {t.hi ? a.hi : a.en}
              </button>
            ))}
          </div>
        )}

        {/* the typing box: the thing we're teaching */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
          className="relative flex shrink-0 items-center gap-2 border-t-2 border-slate/15 bg-white/70 px-2.5 py-2.5"
        >
          <input
            ref={input}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              if (e.target.value.trim() && (phase === "pick" || phase === "box")) setPhase("send");
              if (!e.target.value.trim() && phase === "send") setPhase("pick");
            }}
            onFocus={() => phase === "box" && setPhase("pick")}
            onClick={() => phase === "box" && setPhase("pick")}
            placeholder={t("Type here…", "यहाँ लिखिए…")}
            aria-label={t("Message to AI", "AI को मैसेज")}
            disabled={phase === "reply"}
            className={`h-12 min-w-0 flex-1 rounded-full border-2 bg-white px-4 text-[1rem] text-[#2F3E4C] placeholder:text-[#4F5D6B] focus:outline-none ${phase === "box" ? "target-glow border-coral" : "border-slate/30"}`}
          />
          <button
            type="button"
            onClick={speak}
            disabled={phase === "reply"}
            aria-label={t("Mic: speak instead of typing", "माइक: लिखने की जगह बोलिए")}
            className={`grid h-11 w-11 shrink-0 place-items-center rounded-full text-[1.2rem] transition-transform active:scale-90 ${listening ? "target-glow bg-coral/20" : ""}`}
          >
            🎤
          </button>
          <button
            type="submit"
            disabled={!text.trim() || phase === "reply"}
            aria-label={t("Send", "भेजिए")}
            className={`grid h-12 w-12 shrink-0 place-items-center rounded-full bg-coral text-[1.3rem] text-white transition-transform active:scale-90 disabled:opacity-40 ${phase === "send" ? "target-glow" : ""}`}
          >
            ➤
          </button>

          {phase === "box" && <Pointer className="top-[3.2rem] left-[30%]" say={t("Tap here", "यहाँ टैप कीजिए")} />}
          {phase === "send" && <Pointer className="top-[3.2rem] right-1" say={t("Send", "भेजिए")} />}
        </form>
        {/* room for the pointer and its bubble under the box */}
        {(phase === "box" || phase === "send") && <div aria-hidden className="h-24 shrink-0 bg-white/70" />}
      </div>

      {phase === "done" && (
        <div className="rise-in mt-3 shrink-0 rounded-2xl border-2 border-slate bg-paper p-3">
          <p className="text-[1.05rem] leading-snug font-bold text-slate">{t("Prompt = what you tell AI.", "प्रॉम्प्ट = जो आप AI से कहती हैं.")}</p>
          <p className="mt-1 text-[0.95rem] leading-snug text-muted">
            {t(
              "This same box is at the bottom of ChatGPT, Gemini, and Meta AI in WhatsApp. Tap 🎤 to say it in Hindi.",
              "यही डिब्बा ChatGPT, Gemini और WhatsApp के Meta AI में सबसे नीचे होता है. 🎤 दबाकर हिंदी में बोल भी सकते हैं.",
            )}
          </p>
        </div>
      )}
    </section>
  );
}
