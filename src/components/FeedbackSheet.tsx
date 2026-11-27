"use client";

import { useEffect, useRef, useState } from "react";
import { buzz } from "@/lib/haptic";
import { useT } from "@/lib/i18n";
import { saveFeedback, skipFeedback } from "@/lib/progress";
import { Button } from "./ui";

const WORDS = { en: ["Not good", "Okay", "Good", "Very good", "Loved it"], hi: ["अच्छा नहीं", "ठीक ठाक", "अच्छा", "बहुत अच्छा", "बहुत पसंद आया"] };

/**
 * Asked once after Day 1, 3, 7 and 14: a star rating and, if they like, a few words.
 * Saved on the phone and sent when online. "Not now" won't ask again for that checkpoint.
 */
export function FeedbackSheet({ day, onClose }: { day: number; onClose: () => void }) {
  const t = useT();
  const [stars, setStars] = useState(0);
  const [text, setText] = useState("");
  const [sent, setSent] = useState(false);
  const box = useRef<HTMLTextAreaElement>(null);
  const last = day === 14;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !sent) {
        skipFeedback(day);
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [day, onClose, sent]);

  const send = () => {
    if (!stars) return;
    saveFeedback(day, stars, text, t.lang);
    buzz(15);
    setSent(true);
    setTimeout(onClose, 1400);
  };
  const later = () => {
    skipFeedback(day);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" role="dialog" aria-modal="true" aria-labelledby="fb-title">
      <div className="fade-in absolute inset-0 bg-navy/45" />
      <div className="sheet relative w-full max-w-md rounded-t-3xl border-t-2 border-slate bg-beige px-6 pt-3 pb-7">
        <div aria-hidden className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-slate/25" />
        {sent ? (
          <div className="flex flex-col items-center py-6 text-center" role="status">
            <span className="stamp-in text-[2.6rem]" aria-hidden>
              🙏
            </span>
            <p className="headline mt-2 text-[1.6rem] text-slate">{t("Thank you!", "शुक्रिया!")}</p>
            <p className="mt-1 text-muted">{t("This helps us make the next days better.", "इससे हम आगे के दिन और बेहतर बनाएँगे.")}</p>
          </div>
        ) : (
          <>
            <p className="label text-[0.62rem] text-muted">{t("Quick feedback · 20 seconds", "छोटा सा फ़ीडबैक · 20 सेकंड")}</p>
            <h2 id="fb-title" className="headline mt-1 text-[1.7rem] text-slate">
              {last ? t("How were the 14 days?", "14 दिन कैसे लगे?") : t(`How was Day ${day}?`, `दिन ${day} कैसा लगा?`)}
            </h2>

            <div role="radiogroup" aria-label={t("Your rating, 1 to 5 stars", "आपकी रेटिंग, 1 से 5 स्टार")} className="mt-4 flex justify-between gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={stars === n}
                  aria-label={`${n} · ${WORDS[t.lang][n - 1]}`}
                  onClick={() => {
                    buzz(8);
                    setStars(n);
                  }}
                  className={`squish grid h-14 flex-1 place-items-center text-[2.3rem] leading-none transition-transform ${n <= stars ? "text-coral" : "text-slate/25"} ${stars === n ? "scale-110" : ""}`}
                >
                  ★
                </button>
              ))}
            </div>
            <p className="label h-4 text-center text-[0.65rem] text-coral-deep" aria-live="polite">
              {stars ? WORDS[t.lang][stars - 1] : t("Tap a star", "एक स्टार चुनिए")}
            </p>

            <label className="mt-4 block">
              <span className="label text-[0.62rem] text-muted">{t("Anything to tell us? (optional)", "कुछ कहना चाहेंगे? (ज़रूरी नहीं)")}</span>
              <textarea
                ref={box}
                value={text}
                maxLength={1000}
                onChange={(e) => setText(e.target.value)}
                rows={3}
                placeholder={last ? t("What will you keep using? What should we change?", "आप आगे क्या इस्तेमाल करते रहेंगे? हमें क्या बदलना चाहिए?") : t("What did you like? What was confusing?", "क्या अच्छा लगा? क्या समझ नहीं आया?")}
                className="mt-1.5 w-full resize-none rounded-2xl border-2 border-slate bg-paper p-3.5 text-[1rem] leading-snug text-slate placeholder:text-muted focus:ring-4 focus:ring-coral/40 focus:outline-none"
              />
            </label>

            <Button className="mt-4" onClick={send} disabled={!stars}>
              {t("Send", "भेजें")}
            </Button>
            <button type="button" onClick={later} className="label mx-auto mt-2 flex min-h-11 items-center text-muted underline decoration-coral underline-offset-4">
              {t("Not now", "अभी नहीं")}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
