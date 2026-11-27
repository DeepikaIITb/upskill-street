"use client";

import Link from "next/link";
import { useT } from "@/lib/i18n";
import { SKILLS, skillProgress } from "@/lib/skills";

/** Welcome screen: the promise. Six things you'll be able to do in 14 days. */
export function SkillPromise({ className = "" }: { className?: string }) {
  const t = useT();
  return (
    <section className={`rounded-3xl border-2 border-slate bg-paper px-3.5 py-3 shadow-sticker ${className}`} aria-labelledby="promise-title">
      <h2 id="promise-title" className="label text-[0.62rem] text-coral-deep">
        {t("In 14 days you'll be able to", "14 दिन में आप ये कर पाएँगे")}
      </h2>
      <ul className="stagger mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5">
        {SKILLS.map((s) => (
          <li key={s.id} className="flex items-start gap-1.5 text-[0.84rem] leading-tight font-semibold text-slate">
            <span aria-hidden className="text-[1.05rem] leading-none">
              {s.icon}
            </span>
            <span>{t.hi ? s.title.hi : s.title.en}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** My street: "Skills unlocked 2 of 6", each skill filling up as its days get done. Tap → the full recap. */
export function SkillStrip({ done, className = "" }: { done: Record<number, unknown>; className?: string }) {
  const t = useT();
  const rows = skillProgress(done);
  const count = rows.filter((r) => r.unlocked).length;
  return (
    <section className={className} aria-label={t(`Skills unlocked: ${count} of ${rows.length}`, `खुली स्किल: ${rows.length} में से ${count}`)}>
      <div className="flex items-baseline justify-between">
        <p className="label text-muted">{t("Skills unlocked", "आपकी नई स्किल")}</p>
        <Link href="/done" className="label min-h-11 text-[0.62rem] text-muted underline decoration-coral underline-offset-4">
          {t(`${count} of ${rows.length} · see all ›`, `${rows.length} में से ${count} · सब देखें ›`)}
        </Link>
      </div>
      <ul className="-mt-1 grid grid-cols-3 gap-2">
        {rows.map(({ skill, got, total, unlocked }) => (
          <li key={skill.id}>
            <Link
              href="/done"
              className={`squish flex h-full min-h-[4.6rem] flex-col justify-between rounded-2xl border-2 p-2 ${unlocked ? "border-slate bg-band text-navy shadow-stamp" : "border-dashed border-line text-slate"}`}
            >
              <span className="flex items-center justify-between">
                <span aria-hidden className={`text-[1.1rem] leading-none ${unlocked ? "" : "opacity-60 grayscale"}`}>
                  {skill.icon}
                </span>
                {unlocked && (
                  <span aria-hidden className="grid h-5 w-5 place-items-center rounded-full bg-navy text-[0.65rem] text-white">
                    ✓
                  </span>
                )}
              </span>
              <span className="mt-1 text-[0.72rem] leading-tight font-semibold">{t.hi ? skill.title.hi : skill.title.en}</span>
              <span aria-hidden className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate/15">
                <span className="block h-full rounded-full bg-coral" style={{ width: `${(got / total) * 100}%` }} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
