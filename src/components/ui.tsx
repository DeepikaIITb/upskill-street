import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { LangToggle } from "./Lang";
import { ThemeToggle } from "./ThemeToggle";

/**
 * Page shell: centred phone-width column with the thin poster frame line.
 * Fills the screen exactly when everything fits; on a short screen (small phone, laptop window)
 * it grows and the page scrolls, so the buttons at the bottom are never cut off.
 */
export function Screen({ children, className = "", stage }: { children: ReactNode; className?: string; stage?: ReactNode }) {
  const column = (
    <div className="relative z-[1] mx-auto flex min-h-dvh w-full max-w-md flex-col overflow-x-clip lg:mx-0 lg:shrink-0">
      <div aria-hidden className="pointer-events-none absolute inset-2 border border-line" />
      <main className={`relative flex flex-1 flex-col px-6 pt-4 pb-5 ${className}`}>{children}</main>
    </div>
  );
  if (!stage) return <div className="lg:flex lg:justify-center">{column}</div>;
  // laptop: the phone column on the left, a big 3D model on the right (hidden on phones and tablets)
  return (
    <div className="relative z-[1] mx-auto w-full lg:flex lg:max-w-6xl lg:items-start lg:justify-center lg:gap-[clamp(2rem,5vw,6rem)] lg:px-8">
      {column}
      <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-dvh lg:min-w-0 lg:flex-1 lg:items-center lg:justify-center">{stage}</aside>
    </div>
  );
}

export function Logo({ href = "/today" }: { href?: string }) {
  return (
    <Link href={href} className="label brand inline-flex min-h-11 items-center gap-2 whitespace-nowrap text-slate max-[420px]:gap-1.5 max-[420px]:tracking-[0.1em]!">
      <span aria-hidden className="text-coral text-base leading-none">◆</span>
      Upskill Street
    </Link>
  );
}

export function TopBar({ right }: { right?: ReactNode }) {
  return (
    <header className="mb-3 flex shrink-0 items-center justify-between gap-1.5">
      <Logo />
      <div className="flex items-center gap-1.5">
        {right}
        <LangToggle />
        <ThemeToggle />
      </div>
    </header>
  );
}

export function Label({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <p className={`label text-muted ${className}`}>{children}</p>;
}

/** Bold italic serif headline. Wrap the one emphasised word in <Accent>. */
export function Headline({ children, size = "lg", as: Tag = "h1", className = "" }: { children: ReactNode; size?: "xl" | "lg" | "md"; as?: "h1" | "h2"; className?: string }) {
  const sizes = { xl: "text-[2.5rem]", lg: "text-[2rem]", md: "text-[1.5rem]" };
  return <Tag className={`headline text-slate ${sizes[size]} ${className}`}>{children}</Tag>;
}

export function Accent({ children }: { children: ReactNode }) {
  return <span className="text-coral-ink">{children}</span>;
}

/** Coral stamp badge with a dashed inner ring: big number + tiny mono label. */
export function Badge({ value, label, size = 104, tilt = -8, className = "" }: { value: ReactNode; label: string; size?: number; tilt?: number; className?: string }) {
  return (
    <div
      role="img"
      aria-label={`${value} ${label}`}
      className={`coin relative grid shrink-0 place-items-center rounded-full bg-coral shadow-stamp ${className}`}
      style={{ width: size, height: size, transform: `rotate(${tilt}deg)` }}
    >
      <div aria-hidden className="absolute inset-[6px] rounded-full border-[1.5px] border-dashed border-white/80" />
      <div aria-hidden className="flex flex-col items-center leading-none">
        <span className="font-mono font-bold text-white" style={{ fontSize: size * 0.34 }}>
          {value}
        </span>
        <span className="mt-1 max-w-[78%] text-center font-mono font-bold uppercase leading-tight tracking-[0.08em] text-navy" style={{ fontSize: Math.max(9, size * 0.11) }}>
          {label}
        </span>
      </div>
    </div>
  );
}

/** Full-bleed blue strip, rotated like the poster, holding Fizz's line. */
export function QuoteBand({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <figure className={`relative -mx-10 -rotate-2 bg-band px-10 py-3 ${className}`}>
      <blockquote className="font-serif text-[1.08rem] font-bold leading-snug text-navy">{children}</blockquote>
      <figcaption className="mt-1 font-mono text-xs font-bold tracking-wider text-sig">— Fizz</figcaption>
    </figure>
  );
}

type BtnProps = { variant?: "primary" | "ghost"; className?: string };

const btnBase =
  "squish inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-full px-6 text-xl font-bold disabled:opacity-45";
const btnVariants = {
  primary: "btn-3d bg-coral text-white",
  ghost: "border-2 border-slate/70 text-slate bg-paper/40",
};

export function Button({ variant = "primary", className = "", ...rest }: BtnProps & ComponentProps<"button">) {
  return <button className={`${btnBase} ${btnVariants[variant]} ${className}`} {...rest} />;
}

export function ButtonLink({ variant = "primary", className = "", ...rest }: BtnProps & ComponentProps<typeof Link>) {
  return <Link className={`${btnBase} ${btnVariants[variant]} ${className}`} {...rest} />;
}

/** Soft paper card used for task items. */
export function Paper({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl bg-paper shadow-soft ${className}`}>{children}</div>;
}

export function StepDots({ step }: { step: 0 | 1 | 2 }) {
  const names = ["Know", "Do", "See"];
  return (
    <ol className="flex items-center gap-1.5" aria-label={`Step ${step + 1} of 3: ${names[step]}`}>
      {names.map((n, i) => (
        <li key={n} aria-hidden className={`h-1.5 rounded-full transition-all ${i === step ? "w-6 bg-coral" : i < step ? "w-3 bg-coral" : "w-3 bg-slate/20"}`} />
      ))}
    </ol>
  );
}
