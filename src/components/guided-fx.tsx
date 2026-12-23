"use client";

import { Fragment, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as RPointerEvent, type ReactNode } from "react";

/**
 * Playful effects for the guided lessons. Each one is touch-first (phones have no hover) and none of them
 * hides text a learner needs: titles scatter and come back, the vague AI reply vanishes because it says nothing,
 * AI replies type themselves out (tap to skip). Everything is off when the phone asks for reduced motion.
 */

export function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const m = window.matchMedia("(prefers-reduced-motion: reduce)");
    const on = () => setReduced(m.matches);
    on();
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return reduced;
}

function graphemes(s: string): string[] {
  const Seg = (Intl as unknown as { Segmenter?: new (l?: string, o?: { granularity: string }) => { segment: (s: string) => Iterable<{ segment: string }> } }).Segmenter;
  return Seg ? Array.from(new Seg(undefined, { granularity: "grapheme" }).segment(s), (x) => x.segment) : Array.from(s);
}

const rnd = (a: number, b: number) => a + Math.random() * (b - a);

/**
 * A heading whose pieces play: on a laptop they lean away from the pointer; on a tap they scatter and spring back.
 * Hindi moves by whole words, because splitting Devanagari letters breaks how they join.
 */
export function PlayText({ text, by, as: Tag = "h1", className = "" }: { text: string; by: "letter" | "word"; as?: "h1" | "h2"; className?: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  const reduced = useReducedMotion();
  const words = useMemo(() => text.split(/(\s+)/).filter(Boolean), [text]);
  const timer = useRef<number | undefined>(undefined);

  const pieces = () => Array.from(ref.current?.querySelectorAll<HTMLElement>(".g-u") ?? []);
  const settle = () => pieces().forEach((p) => (p.style.transform = ""));

  const lean = (e: RPointerEvent) => {
    if (reduced || e.pointerType !== "mouse") return;
    for (const p of pieces()) {
      const r = p.getBoundingClientRect();
      const dx = r.left + r.width / 2 - e.clientX;
      const dy = r.top + r.height / 2 - e.clientY;
      const d = Math.hypot(dx, dy) || 1;
      const R = 110;
      if (d > R) {
        p.style.transform = "";
        continue;
      }
      const push = (1 - d / R) * 16;
      p.style.transform = `translate(${(dx / d) * push}px, ${(dy / d) * push}px) rotate(${(dx / d) * push * 0.8}deg)`;
    }
  };

  const scatter = () => {
    if (reduced) return;
    window.clearTimeout(timer.current);
    pieces().forEach((p) => (p.style.transform = `translate(${rnd(-22, 22)}px, ${rnd(-30, 10)}px) rotate(${rnd(-28, 28)}deg)`));
    timer.current = window.setTimeout(settle, 520);
  };
  useEffect(() => () => window.clearTimeout(timer.current), []);

  return (
    <Tag ref={ref} className={`g-play ${className}`} aria-label={text} onPointerMove={lean} onPointerLeave={settle} onPointerDown={scatter}>
      <span aria-hidden="true">
        {words.map((w, i) =>
          /^\s+$/.test(w) ? (
            <span key={i}> </span>
          ) : by === "word" ? (
            <span key={i} className="g-u g-word">
              {w}
            </span>
          ) : (
            <span key={i} className="g-word">
              {graphemes(w).map((c, j) => (
                <span key={j} className="g-u">
                  {c}
                </span>
              ))}
            </span>
          ),
        )}
      </span>
    </Tag>
  );
}

/** AI replies type themselves out, like a real chat. A tap shows the rest at once. Layout never jumps. */
export function Typed({ lines, boldFirst = false, speed = 16, className = "" }: { lines: string[]; boldFirst?: boolean; speed?: number; className?: string }) {
  const reduced = useReducedMotion();
  const key = lines.join("\n"); // a new array with the same words must not restart the typing
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const units = useMemo(() => lines.map(graphemes), [key]);
  const total = units.reduce((n, l) => n + l.length, 0);
  const [n, setN] = useState(0);
  useEffect(() => {
    setN(0);
  }, [key]);
  useEffect(() => {
    if (reduced) return setN(total);
    if (n >= total) return;
    const t = window.setTimeout(() => setN((x) => Math.min(total, x + 2)), speed);
    return () => window.clearTimeout(t);
  }, [n, total, speed, reduced]);

  let left = n;
  return (
    <div className={className} onPointerDown={() => setN(total)}>
      <span className="sr-only">{lines.join(" ")}</span>
      <div aria-hidden="true">
        {units.map((u, i) => {
          const k = Math.max(0, Math.min(u.length, left));
          left -= u.length;
          return (
            <p key={i} className={boldFirst && i === 0 && lines.length > 1 ? "font-semibold" : ""}>
              {u.slice(0, k).join("")}
              {k < u.length && k > 0 && <span className="g-caret" />}
              <span className="opacity-0">{u.slice(k).join("")}</span>
            </p>
          );
        })}
      </div>
    </div>
  );
}

/** Text that vanishes when touched: each word drifts off and fades. Used only for the vague reply that says nothing. */
export function Vanish({ text, gone, onGone }: { text: string; gone: boolean; onGone: () => void }) {
  const reduced = useReducedMotion();
  const words = useMemo(() => text.split(" ").map((w) => ({ w, dx: rnd(-40, 40), dy: rnd(-46, -8), r: rnd(-30, 30), delay: rnd(0, 220) })), [text]);
  return (
    <button type="button" className="g-vanish" onClick={onGone} aria-pressed={gone} aria-label={gone ? text : `${text}. Tap to see what's left.`}>
      <span aria-hidden="true">
        {words.map((x, i) => (
          <Fragment key={i}>
          <span
            className="g-vword"
            style={
              gone
                ? ({ transform: reduced ? "none" : `translate(${x.dx}px, ${x.dy}px) rotate(${x.r}deg)`, opacity: 0, filter: "blur(4px)", transitionDelay: `${x.delay}ms` } as CSSProperties)
                : undefined
            }
          >
            {x.w}
          </span>{" "}
          </Fragment>
        ))}
      </span>
    </button>
  );
}

/** Pointer tilt for cards: they lean toward a finger or the mouse. */
export function useTilt(reduced: boolean) {
  const move = useCallback(
    (e: RPointerEvent<HTMLElement>) => {
      if (reduced) return;
      const el = e.currentTarget;
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      el.style.transform = `perspective(520px) rotateX(${y * -16}deg) rotateY(${x * 16}deg) scale(1.04)`;
    },
    [reduced],
  );
  const reset = useCallback((e: RPointerEvent<HTMLElement>) => {
    e.currentTarget.style.transform = "";
  }, []);
  return { onPointerMove: move, onPointerLeave: reset, onPointerUp: reset, onPointerCancel: reset };
}

type Bit = { id: number; x: number; y: number; kind: "ripple" | "dot"; dx?: number; dy?: number; color?: string };

/** A layer over the lesson for tap ripples and little bursts of dots. Decoration only: it never takes a tap. */
export function useFx(reduced: boolean) {
  const [bits, setBits] = useState<Bit[]>([]);
  const id = useRef(0);
  const add = useCallback((b: Omit<Bit, "id">[]) => {
    const made = b.map((x) => ({ ...x, id: ++id.current }));
    setBits((s) => [...s, ...made]);
    window.setTimeout(() => setBits((s) => s.filter((x) => !made.includes(x))), 750);
  }, []);
  const ripple = useCallback((x: number, y: number) => !reduced && add([{ x, y, kind: "ripple" }]), [add, reduced]);
  const burst = useCallback(
    (el: Element, color: string, n = 10) => {
      if (reduced) return;
      const r = el.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      add(
        Array.from({ length: n }, (_, i) => {
          const a = (i / n) * Math.PI * 2 + rnd(-0.3, 0.3);
          const d = rnd(28, 52);
          return { x: cx, y: cy, kind: "dot" as const, dx: Math.cos(a) * d, dy: Math.sin(a) * d, color };
        }),
      );
    },
    [add, reduced],
  );
  const layer: ReactNode = (
    <div className="g-fx" aria-hidden="true">
      {bits.map((b) =>
        b.kind === "ripple" ? (
          <span key={b.id} className="g-ripple" style={{ left: b.x, top: b.y }} />
        ) : (
          <span key={b.id} className="g-dot" style={{ left: b.x, top: b.y, background: b.color, "--dx": `${b.dx}px`, "--dy": `${b.dy}px` } as CSSProperties} />
        ),
      )}
    </div>
  );
  return { layer, ripple, burst };
}
