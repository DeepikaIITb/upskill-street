"use client";

import Image from "next/image";
import { QuoteBand } from "./ui";

export type Mood = "idle" | "happy" | "oops";

const ALT = "Fizz, the Upskill Street mascot: a friendly orange soda can with a straw, looking right at you with a big smile";

// fixed bubble layout (no randomness, so server and client render the same)
const BUBBLES = [
  { left: 12, size: 10, delay: 0, dur: 4.2 },
  { left: 78, size: 7, delay: 1.1, dur: 3.6 },
  { left: 30, size: 6, delay: 2.0, dur: 4.8 },
  { left: 88, size: 11, delay: 0.6, dur: 5.2 },
  { left: 55, size: 8, delay: 2.7, dur: 3.9 },
  { left: 5, size: 6, delay: 3.3, dur: 4.4 },
  { left: 66, size: 9, delay: 1.7, dur: 4.6 },
  { left: 42, size: 12, delay: 0.3, dur: 5.6 },
];

/**
 * One image, three moods via CSS transforms:
 *  idle  = gentle bob
 *  happy = tilt + hop, plus extra bubbles drifting up
 *  oops  = small shake
 * All motion is switched off under prefers-reduced-motion (see globals.css).
 */
export function Fizz({
  mood = "idle",
  width = 150,
  bubbles,
  priority,
  talking = false,
  className = "",
}: {
  mood?: Mood;
  width?: number;
  bubbles?: boolean;
  priority?: boolean;
  /** mouth moves while narration is playing */
  talking?: boolean;
  className?: string;
}) {
  const showBubbles = bubbles ?? mood === "happy";
  const count = mood === "happy" ? BUBBLES.length : 4;
  return (
    <div className={`relative ${className}`} style={{ width }}>
      {showBubbles && (
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-1/4 top-0 overflow-visible">
          {BUBBLES.slice(0, count).map((b, i) => (
            <span
              key={i}
              className="bubble absolute bottom-0 rounded-full border border-slate/30 bg-white/40"
              style={{ left: `${b.left}%`, width: b.size, height: b.size, animationDelay: `${b.delay}s`, animationDuration: `${b.dur}s` }}
            />
          ))}
        </div>
      )}
      {/* while talking: sound waves coming out of Fizz's mouth side, and a chatty little bounce */}
      {talking && (
        <svg aria-hidden viewBox="0 0 40 60" className="absolute top-[42%] -left-[34%] w-[32%] overflow-visible" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round">
          <path className="fizz-wave" d="M32 22Q26 30 32 38" />
          <path className="fizz-wave" style={{ animationDelay: "0.15s" }} d="M22 14Q12 30 22 46" />
          <path className="fizz-wave" style={{ animationDelay: "0.3s" }} d="M12 6Q-2 30 12 54" />
        </svg>
      )}
      <div className={talking ? "fizz-chatter origin-bottom" : undefined}>
        {/* key forces the reaction animation to replay when the mood changes */}
        <div key={mood} className={`relative origin-bottom fizz-${mood}`}>
          <Image src="/fizz-body.png" alt={ALT} width={597} height={727} priority={priority} sizes={`${width}px`} className="fizz-liquid h-auto w-full select-none" draggable={false} />
          <Face mood={mood} talking={talking} />
        </div>
      </div>
    </div>
  );
}

/** Fizz peeking over the blue quote band: the standard "Fizz says" block on every screen. */
export function FizzSays({ children, mood = "idle", width = 76, className = "" }: { children: React.ReactNode; mood?: Mood; width?: number; className?: string }) {
  return (
    <div className={`shrink-0 ${className}`}>
      <div className="flex justify-end">
        <div className="relative z-0 mr-3" style={{ marginBottom: -Math.round(width * 0.38) }}>
          <Fizz mood={mood} width={width} bubbles={mood === "happy" ? true : undefined} />
        </div>
      </div>
      <QuoteBand className="relative z-10 mt-0">{children}</QuoteBand>
    </div>
  );
}

/**
 * Front-facing face drawn over the can (same 597x727 grid as the image), so Fizz looks straight at you.
 * Eyes blink now and then; the mouth moves while Fizz is talking.
 */
function Face({ mood, talking }: { mood: Mood; talking: boolean }) {
  const ink = "#1E2125";
  const mouth =
    mood === "oops" ? (
      <ellipse cx="322" cy="446" rx="13" ry="16" fill={ink} />
    ) : (
      <g>
        <path d={mood === "happy" ? "M282 420Q322 428 362 420Q358 480 322 482Q286 480 282 420Z" : "M292 424Q322 430 352 424Q350 468 322 470Q294 468 292 424Z"} fill={ink} />
        <path d={mood === "happy" ? "M300 468Q322 450 344 468Q322 481 300 468Z" : "M306 460Q322 448 338 460Q322 469 306 460Z"} fill="#F2876F" />
      </g>
    );
  return (
    <svg aria-hidden viewBox="0 0 597 727" className="pointer-events-none absolute inset-0 h-full w-full">
      {/* friendly raised brows */}
      <g stroke={ink} strokeWidth="7" strokeLinecap="round" fill="none" transform={mood === "oops" ? "translate(0 -8)" : undefined}>
        <path d="M250 324Q272 310 294 322" />
        <path d="M350 322Q372 310 394 324" />
      </g>
      {/* eyes with catchlights, looking straight out */}
      <g className="fizz-eyes">
        {[272, 372].map((x) => (
          <g key={x}>
            <ellipse cx={x} cy="372" rx="25" ry="31" fill={ink} />
            <circle cx={x + 8} cy="360" r="9" fill="#fff" />
            <circle cx={x - 8} cy="384" r="4" fill="#fff" opacity="0.8" />
          </g>
        ))}
      </g>
      {/* rosy cheeks */}
      <ellipse cx="230" cy="420" rx="22" ry="12" fill="#FF9A80" opacity="0.65" />
      <ellipse cx="414" cy="420" rx="22" ry="12" fill="#FF9A80" opacity="0.65" />
      <g className={talking ? "fizz-talk" : undefined}>{mouth}</g>
    </svg>
  );
}
