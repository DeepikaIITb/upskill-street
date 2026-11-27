"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * The Blender models (public/models, built by scripts/blender/make-models.py).
 *
 *  <Model/>   live 3D: spins slowly, drag / swipe sideways to turn it. Starts as the pre-rendered
 *             image, and only swaps to WebGL once it is on screen, so phones pay nothing until then.
 *             Stays a still image under reduced-motion, Data Saver, or when WebGL is missing.
 *  <Still/>   just the pre-rendered image (no WebGL at all) for small, decorative spots.
 */
export type ModelName = "chip" | "bubble" | "target" | "coin" | "sign" | "rocket";

export const MODEL_ALT: Record<ModelName, string> = {
  chip: "A chunky 3D computer chip with AI printed on it",
  bubble: "A 3D chat bubble with three typing dots",
  target: "A 3D bullseye with a dart in the middle",
  coin: "A 3D coral coin with a star on it",
  sign: "A 3D street sign reading Upskill St and AI Ave",
  rocket: "A little 3D rocket lifting off",
};

/** light/dark renders, swapped by CSS on [data-theme] so there is no flash. `tone` pins one (for always-dark cards). */
export function Still({ name, size, className = "", alt = "", tone }: { name: ModelName; size: number | string; className?: string; alt?: string; tone?: "light" | "dark" }) {
  if (tone)
    return (
      <span className={`relative inline-block shrink-0 ${className}`} style={{ width: size, height: size }} role={alt ? "img" : undefined} aria-label={alt || undefined} aria-hidden={alt ? undefined : true}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/models/${name}-${tone}.webp`} alt="" width={512} height={512} decoding="async" draggable={false} className="absolute inset-0 h-full w-full object-contain" />
      </span>
    );
  return (
    <span className={`still relative inline-block shrink-0 ${className}`} style={{ width: size, height: size }} role={alt ? "img" : undefined} aria-label={alt || undefined} aria-hidden={alt ? undefined : true}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/models/${name}-light.webp`} alt="" width={512} height={512} decoding="async" draggable={false} className="still-light" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/models/${name}-dark.webp`} alt="" width={512} height={512} decoding="async" loading="lazy" draggable={false} className="still-dark" />
    </span>
  );
}

function canGoLive() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (conn?.saveData) return false;
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

export function Model({ name, size = 240, className = "", label, spin = 0.35, shadow = false }: { name: ModelName; size?: number | string; className?: string; label?: string; spin?: number; shadow?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const el = box.current;
    const cv = canvas.current;
    if (!el || !cv || !canGoLive()) return;
    let stop: (() => void) | null = null;
    let cancelled = false;
    // wait until it is (nearly) on screen; display:none (e.g. the laptop stage on a phone) never fires
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting) || stop || cancelled) return;
        io.disconnect();
        import("./model-runtime").then(({ mount }) => {
          if (cancelled) return;
          stop = mount(cv, el, `/models/${name}.glb`, { spin, onReady: () => setLive(true) });
        });
      },
      { rootMargin: "120px" },
    );
    io.observe(el);
    return () => {
      cancelled = true;
      io.disconnect();
      stop?.();
    };
  }, [name, spin]);

  return (
    <div
      ref={box}
      role="img"
      aria-label={label ?? MODEL_ALT[name]}
      className={`model3d relative shrink-0 ${live ? "is-live" : ""} ${className}`}
      style={{ width: size, height: size }}
    >
      {shadow && <span aria-hidden className="floor-shadow" />}
      <div className="model-poster absolute inset-0">
        <Still name={name} size="100%" />
      </div>
      <canvas ref={canvas} className="model-canvas absolute inset-0 h-full w-full" />
    </div>
  );
}

/**
 * Laptop / desktop only (see <Screen stage>): a big live model beside the phone column,
 * with a line about what this screen is for and a couple of small floating stills.
 */
export function Stage({ model, kicker, title, note, extras = [] }: { model: ModelName; kicker: string; title: ReactNode; note?: ReactNode; extras?: ModelName[] }) {
  const spots = ["top-[4%] left-[2%]", "bottom-[10%] right-[0%]", "top-[8%] right-[4%]"];
  const delays = [-1.5, -3.5, -0.5];
  return (
    <div className="relative flex w-full flex-col items-center">
      <div className="relative">
        <Model name={model} size="min(34vw, 58vh, 460px)" shadow />
        {extras.slice(0, 3).map((n, i) => (
          <span key={n} className={`float-y pointer-events-none absolute ${spots[i]}`} style={{ animationDelay: `${delays[i]}s` }}>
            <Still name={n} size={i === 1 ? 92 : 70} />
          </span>
        ))}
      </div>
      <div className="stage-caption mt-2 max-w-sm text-center">
        <p className="label text-coral-deep">{kicker}</p>
        <p className="headline mt-1 text-[2.1rem] leading-tight text-slate">{title}</p>
        {note && <p className="mt-2 text-[0.95rem] text-muted">{note}</p>}
        <p className="label mt-4 text-[0.62rem] text-muted" aria-hidden>
          ⟷ drag to spin
        </p>
      </div>
    </div>
  );
}
