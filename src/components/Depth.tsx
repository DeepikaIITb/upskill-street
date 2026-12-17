"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { Still } from "./Model";

/**
 * The 3D layer. Pure CSS 3D transforms (no WebGL), so it stays smooth on low-end phones:
 *  - <Ambient/>  floating cubes, glossy spheres, a ring and little "AI" chips behind every screen,
 *                drifting with the pointer (or the phone's tilt on Android)
 *  - <Tilt/>     a card that leans towards your finger, with a moving shine
 *  - <Orbit/>    chips circling Fizz on the welcome screen
 * Everything freezes under prefers-reduced-motion (see globals.css).
 */

/** Writes --px / --py (-1..1) on <html> from the pointer or device tilt. One listener for the whole app. */
function useParallax() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const root = document.documentElement;
    let raf = 0;
    let tx = 0;
    let ty = 0;
    let x = 0;
    let y = 0;
    const loop = () => {
      x += (tx - x) * 0.06;
      y += (ty - y) * 0.06;
      root.style.setProperty("--px", x.toFixed(3));
      root.style.setProperty("--py", y.toFixed(3));
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.002 ? requestAnimationFrame(loop) : 0;
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(loop);
    };
    const onMove = (e: PointerEvent) => {
      tx = (e.clientX / innerWidth) * 2 - 1;
      ty = (e.clientY / innerHeight) * 2 - 1;
      kick();
    };
    const onTilt = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return;
      tx = Math.max(-1, Math.min(1, e.gamma / 30));
      ty = Math.max(-1, Math.min(1, (e.beta - 45) / 30));
      kick();
    };
    addEventListener("pointermove", onMove, { passive: true });
    addEventListener("deviceorientation", onTilt, { passive: true });
    return () => {
      removeEventListener("pointermove", onMove);
      removeEventListener("deviceorientation", onTilt);
      cancelAnimationFrame(raf);
    };
  }, []);
}

/** depth 0 (far, small, soft) .. 1 (near, sharp, moves most with the pointer) */
function Layer({ depth, style, className = "", children }: { depth: number; style: CSSProperties; className?: string; children: ReactNode }) {
  const shift = 10 + depth * 34;
  return (
    <div
      className={`absolute ${className}`}
      style={{
        ...style,
        transform: `translate3d(calc(var(--px, 0) * ${-shift}px), calc(var(--py, 0) * ${-shift}px), 0)`,
        filter: depth < 0.35 ? `blur(${(0.35 - depth) * 6}px)` : undefined,
        opacity: 0.55 + depth * 0.45,
      }}
    >
      {children}
    </div>
  );
}

export function Cube({ size = 44, faces = ["var(--coral)", "var(--coral-soft)", "var(--s3-accent)", "var(--band)", "var(--navy)", "var(--s0-bg)"], speed = 16, delay = 0 }: { size?: number; faces?: string[]; speed?: number; delay?: number }) {
  const h = size / 2;
  const t = [`rotateY(0deg)`, `rotateY(90deg)`, `rotateY(180deg)`, `rotateY(-90deg)`, `rotateX(90deg)`, `rotateX(-90deg)`];
  return (
    <div className="float-y" style={{ animationDelay: `${delay}s`, perspective: 600 }}>
      <div className="cube spin3d" style={{ width: size, height: size, animationDuration: `${speed}s`, animationDelay: `${delay}s` }}>
        {t.map((r, i) => (
          <span key={i} className="cube-face" style={{ background: faces[i % faces.length], transform: `${r} translateZ(${h}px)` }} />
        ))}
      </div>
    </div>
  );
}

export function Sphere({ size = 40, color = "coral", delay = 0 }: { size?: number; color?: "coral" | "steel" | "band" | "navy"; delay?: number }) {
  return <span className={`sphere sphere-${color} float-y block`} style={{ width: size, height: size, animationDelay: `${delay}s` }} />;
}

export function Ring({ size = 70, delay = 0 }: { size?: number; delay?: number }) {
  return (
    <div className="float-y" style={{ animationDelay: `${delay}s`, perspective: 500 }}>
      <div className="ring3d" style={{ width: size, height: size }}>
        <span />
        <span />
      </div>
    </div>
  );
}

export function Chip({ children, delay = 0, className = "" }: { children: ReactNode; delay?: number; className?: string }) {
  return (
    <span className={`chip3d float-tilt ${className}`} style={{ animationDelay: `${delay}s` }}>
      {children}
    </span>
  );
}

/** Fixed scene behind every page. Kept to the edges so it never sits under body text. */
export function Ambient() {
  useParallax();
  return (
    <div aria-hidden className="ambient pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {/* soft colour glows */}
      <span className="glow glow-a" />
      <span className="glow glow-b" />
      <span className="glow glow-c" />

      <Layer depth={0.2} style={{ top: "14%", left: "-18px" }}>
        <Sphere size={64} color="band" delay={-2} />
      </Layer>
      <Layer depth={0.9} style={{ top: "8%", right: "5%" }} className="hidden sm:block">
        <span className="float-y block" style={{ animationDelay: "-4s" }}>
          <Still name="coin" size={54} />
        </span>
      </Layer>
      <Layer depth={0.55} style={{ top: "38%", right: "-14px" }}>
        <Sphere size={30} color="steel" delay={-1} />
      </Layer>
      <Layer depth={0.3} style={{ top: "70%", left: "2%" }}>
        <Ring size={58} delay={-3} />
      </Layer>
      <Layer depth={0.85} style={{ bottom: "6%", left: "-10px" }}>
        <Sphere size={46} color="coral" delay={-5} />
      </Layer>
      <Layer depth={0.15} style={{ bottom: "26%", right: "4%" }} className="hidden sm:block">
        <span className="float-y block" style={{ animationDelay: "-2s" }}>
          <Still name="bubble" size={44} />
        </span>
      </Layer>
      <Layer depth={0.45} style={{ top: "3%", left: "42%" }}>
        <Sphere size={12} color="steel" delay={-2.5} />
      </Layer>

      {/* laptops: Blender props along the outer edges, clear of the column and the 3D stage */}
      <div className="hidden lg:block">
        <Layer depth={0.7} style={{ top: "18%", left: "2.5%" }}>
          <span className="float-y block" style={{ animationDelay: "-1s" }}>
            <Still name="chip" size={84} />
          </span>
        </Layer>
        <Layer depth={0.4} style={{ bottom: "14%", left: "3%" }}>
          <span className="float-y block" style={{ animationDelay: "-3s" }}>
            <Still name="rocket" size={76} />
          </span>
        </Layer>
        <Layer depth={0.8} style={{ bottom: "8%", right: "2.5%" }}>
          <span className="float-y block" style={{ animationDelay: "-5s" }}>
            <Still name="target" size={80} />
          </span>
        </Layer>
        <Layer depth={0.35} style={{ top: "46%", left: "6%" }}>
          <Cube size={40} delay={-6} />
        </Layer>
        <Layer depth={0.6} style={{ top: "12%", right: "22%" }}>
          <Chip delay={-2}>✦ prompt</Chip>
        </Layer>
      </div>
    </div>
  );
}

/**
 * Leans towards the pointer/finger in 3D, with a soft shine following it.
 * Children can pop forward with the .z-pop / .z-pop-sm classes.
 */
export function Tilt({ children, className = "", max = 9 }: { children: ReactNode; className?: string; max?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const set = (rx: number, ry: number, gx: number, gy: number, on: boolean) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        el.style.setProperty("--rx", `${rx}deg`);
        el.style.setProperty("--ry", `${ry}deg`);
        el.style.setProperty("--gx", `${gx}%`);
        el.style.setProperty("--gy", `${gy}%`);
        el.style.setProperty("--glare", on ? "1" : "0");
      });
    };
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      set((0.5 - y) * max * 2, (x - 0.5) * max * 2, x * 100, y * 100, true);
    };
    const leave = () => set(0, 0, 50, 50, false);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    el.addEventListener("pointerup", leave);
    el.addEventListener("pointercancel", leave);
    return () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
      el.removeEventListener("pointerup", leave);
      el.removeEventListener("pointercancel", leave);
      cancelAnimationFrame(raf);
    };
  }, [max]);
  return (
    <div className="tilt-stage">
      <div ref={ref} className={`tilt ${className}`}>
        {children}
        <span aria-hidden className="tilt-glare" />
      </div>
    </div>
  );
}

/**
 * Chips orbiting in a tilted 3D ellipse around `children`. Both share one 3D context,
 * so the browser sorts depth: chips pass in front of and behind the thing in the middle.
 */
export function Orbit({ items, radius = 120, speed = 18, centerY = "45%", children }: { items: ReactNode[]; radius?: number; speed?: number; centerY?: string; children: ReactNode }) {
  return (
    <div className="orbit-stage">
      {children}
      <div aria-hidden className="orbit pointer-events-none" style={{ animationDuration: `${speed}s`, top: centerY }}>
        {items.map((it, i) => (
          <div key={i} className="orbit-arm" style={{ transform: `rotateY(${(360 / items.length) * i}deg) translateZ(${radius}px)` }}>
            <div className="orbit-face" style={{ animationDuration: `${speed}s`, "--a": `${(360 / items.length) * i}deg` } as CSSProperties}>
              {it}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Soft floor shadow under a floating object, breathing with the bob. */
export function FloorShadow({ className = "" }: { className?: string }) {
  return <span aria-hidden className={`floor-shadow ${className}`} />;
}
