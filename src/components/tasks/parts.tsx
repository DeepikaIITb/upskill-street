"use client";

import type { ReactNode } from "react";
import { Button } from "@/components/ui";
import { useT } from "@/lib/i18n";

const LETTERS = "ABCDEFGH";

/** A tappable answer card. Selected = blue band fill + sticker shadow, like the poster. */
export function Choice({
  index,
  selected,
  state,
  onClick,
  children,
  mono,
  disabled,
}: {
  index: number;
  selected?: boolean;
  /** after answering (quiz): show right / wrong */
  state?: "right" | "wrong" | "dim";
  onClick: () => void;
  children: ReactNode;
  mono?: boolean;
  disabled?: boolean;
}) {
  const look =
    state === "right"
      ? "bg-slate text-beige shadow-sticker"
      : state === "wrong"
        ? "border-dashed !border-coral-ink bg-paper text-slate line-through decoration-coral-ink decoration-2"
        : state === "dim"
          ? "bg-paper text-muted opacity-70"
          : selected
            ? "choice-pop bg-band text-navy shadow-sticker"
            : "bg-paper text-slate";
  const chip = state === "right" ? "✓" : state === "wrong" ? "✕" : LETTERS[index];
  return (
    <button
      type="button"
      aria-pressed={selected}
      disabled={disabled}
      onClick={onClick}
      className={`squish flex min-h-14 w-full items-start gap-3 rounded-2xl border-2 border-slate px-4 py-3 text-left transition-[transform,background-color] duration-150 ${look}`}
    >
      <span
        aria-hidden
        className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 font-mono text-xs font-bold ${state === "wrong" ? "border-coral-ink text-coral-ink" : selected || state === "right" ? "border-navy bg-white/60 text-navy" : "border-slate/50"}`}
      >
        {chip}
      </span>
      <span className={`min-w-0 flex-1 leading-snug ${mono ? "font-mono text-[0.9rem]" : "text-[1.02rem] font-medium"}`}>{children}</span>
    </button>
  );
}

/**
 * The commit button at the bottom of every task, in the thumb zone.
 * Until it's ready it says what's missing ("Tap a line first") instead of just looking faded.
 */
export function LockIn({ ready, onClick, hint, children }: { ready: boolean; onClick: () => void; hint: string; children?: ReactNode }) {
  const t = useT();
  return (
    <Button
      className={`mt-auto shrink-0 ${ready ? "cta-nudge" : "!bg-transparent !bg-none border-2 border-dashed border-slate/60 !text-[1.1rem] !text-muted !opacity-100 !shadow-none"}`}
      disabled={!ready}
      onClick={onClick}
    >
      {ready ? (children ?? t("Lock it in ✓", "पक्का करें ✓")) : hint}
    </Button>
  );
}
