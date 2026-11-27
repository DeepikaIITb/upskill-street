"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Confetti } from "@/components/Confetti";
import { Stage } from "@/components/Model";
import { Accent, Badge, Button, Label, Screen, TopBar } from "@/components/ui";
import { shareBadge } from "@/lib/badgeImage";
import { BADGES, COURSE, TOTAL_DAYS } from "@/lib/course";
import { useT } from "@/lib/i18n";
import { skillProgress } from "@/lib/skills";
import { useStore } from "@/lib/useStore";

/**
 * The recap: what you can do now, what you actually did, and your own words.
 * Opens from Today when the course is finished, from Day 14's result, and from My street.
 * Mid-course it shows the same page as "so far".
 */
export default function Done() {
  const router = useRouter();
  const snap = useStore();
  const t = useT();
  const [msg, setMsg] = useState("");

  useEffect(() => {
    if (snap && !snap.store.profile) router.replace("/");
  }, [snap, router]);

  if (!snap?.store.profile) return <Screen>{null}</Screen>;

  const { store, status } = snap;
  const name = store.profile!.firstName;
  const finished = status.completedCount >= TOTAL_DAYS;
  const skills = skillProgress(store.done);
  const unlocked = skills.filter((s) => s.unlocked).length;
  const missionDays = Object.keys(store.missions)
    .map(Number)
    .sort((a, b) => a - b);
  const words = COURSE.days.filter((d) => d.tech && store.done[d.day]).map((d) => d.tech!.term);
  const last = store.done[TOTAL_DAYS]?.answer;
  const oneThing = typeof last === "string" && last.trim() ? last.trim() : null;

  const summary = [
    t(`I just ${finished ? "finished" : "did"} ${status.completedCount} of ${TOTAL_DAYS} days of AI at Work on Upskill Street.`, `मैंने Upskill Street पर AI at Work के ${TOTAL_DAYS} में से ${status.completedCount} दिन ${finished ? "पूरे कर लिए" : "किए"}.`),
    t("Now I can:", "अब मैं:"),
    ...skills.filter((s) => s.unlocked).map((s) => `${s.skill.icon} ${t.hi ? s.skill.title.hi : s.skill.title.en}`),
    oneThing ? t(`My one thing: "${oneThing}"`, `मेरी एक बात: "${oneThing}"`) : "",
  ]
    .filter(Boolean)
    .join("\n");

  const shareText = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ text: summary });
        setMsg(t("Sent!", "भेज दिया!"));
        return;
      }
    } catch {
      return; // they closed the share sheet
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(summary)}`, "_blank", "noopener");
  };

  const stage = (
    <Stage
      model={finished ? "coin" : "rocket"}
      kicker={t("What you got out of it", "आपको क्या मिला")}
      title={t(`${unlocked} of ${skills.length} skills unlocked.`, `${skills.length} में से ${unlocked} स्किल खुलीं.`)}
      note={t(`${missionDays.length} real-life missions done · ${words.length} AI words`, `${missionDays.length} असली मिशन पूरे · ${words.length} AI शब्द`)}
    />
  );

  return (
    <Screen stage={stage}>
      {finished && <Confetti />}
      <TopBar
        right={
          <Link href="/progress" className="label inline-flex min-h-11 items-center px-1 whitespace-nowrap text-muted underline decoration-coral underline-offset-4 max-[420px]:px-0 max-[420px]:tracking-[0.1em]!">
            {t("My street", "मेरी स्ट्रीट")}
          </Link>
        }
      />

      <div className="flex shrink-0 items-start justify-between gap-3">
        <div className="min-w-0">
          <Label className="text-coral-deep">{finished ? t("14 days, done", "14 दिन, पूरे") : t(`So far · day ${status.completedCount} of ${TOTAL_DAYS}`, `अब तक · ${TOTAL_DAYS} में से ${status.completedCount} दिन`)}</Label>
          <h1 className="headline mt-1 text-[2.1rem] leading-[1.05] text-slate">
            {finished ? (
              t.hi ? (
                <>
                  {name}, अब आप <Accent>स्ट्रीट स्मार्ट</Accent> हैं.
                </>
              ) : (
                <>
                  Street smart, <Accent>{name}.</Accent>
                </>
              )
            ) : t.hi ? (
              <>
                अब तक आपने <Accent>क्या सीखा.</Accent>
              </>
            ) : (
              <>
                What you&apos;ve got <Accent>so far.</Accent>
              </>
            )}
          </h1>
        </div>
        <Badge value={`${unlocked}/${skills.length}`} label={t("Skills", "स्किल")} size={82} tilt={8} className="stamp-in" />
      </div>

      <section className="mt-4 shrink-0" aria-labelledby="can-title">
        <h2 id="can-title" className="label text-muted">
          {t("What you can do now", "अब आप ये कर सकते हैं")}
        </h2>
        <ul className="mt-2 grid grid-cols-2 gap-1.5">
          {skills.map(({ skill, got, total, unlocked: on }) => (
            <li
              key={skill.id}
              title={t.hi ? skill.line.hi : skill.line.en}
              className={`flex min-h-[3.4rem] items-center gap-2 rounded-xl border-2 px-2.5 py-1.5 ${on ? "border-slate bg-paper" : "border-dashed border-line"}`}
            >
              <span aria-hidden className={`text-[1.15rem] leading-none ${on ? "" : "opacity-50 grayscale"}`}>
                {skill.icon}
              </span>
              <span className={`min-w-0 flex-1 text-[0.8rem] leading-tight font-semibold ${on ? "text-slate" : "text-muted"}`}>{t.hi ? skill.title.hi : skill.title.en}</span>
              <span className={`shrink-0 text-[0.75rem] ${on ? "text-good" : "text-muted"}`}>{on ? "✓" : `${got}/${total}`}</span>
            </li>
          ))}
        </ul>
      </section>

      <ul className="mt-4 grid shrink-0 grid-cols-3 gap-1.5" aria-label={t("Your numbers", "आपके नंबर")}>
        {[
          [status.completedCount, t("days", "दिन")],
          [missionDays.length, t("missions", "मिशन")],
          [words.length, t("AI words", "AI शब्द")],
        ].map(([n, label]) => (
          <li key={String(label)} className="rounded-xl bg-paper px-2 py-2 text-center">
            <span className="block text-[1.5rem] leading-none font-semibold text-slate">{n}</span>
            <span className="mt-1 block text-[0.72rem] text-muted">{label}</span>
          </li>
        ))}
      </ul>

      {oneThing && (
        <section className="mt-4 shrink-0 rounded-xl border-l-4 border-coral bg-paper px-3.5 py-2.5">
          <p className="label text-[0.58rem] text-muted">{t("Your one thing (Day 14)", "आपकी एक बात (दिन 14)")}</p>
          <p className="mt-0.5 line-clamp-2 font-serif text-[1rem] leading-snug font-bold text-slate italic">“{oneThing}”</p>
        </section>
      )}

      <div className="mt-auto flex shrink-0 flex-col gap-2 pt-4">
        <Button onClick={shareText}>{t("Share what I learned", "मैंने क्या सीखा, शेयर करें")}</Button>
        {finished && (
          <Button
            variant="ghost"
            onClick={async () => {
              const r = await shareBadge(BADGES[1], name);
              setMsg(r === "downloaded" ? t("Badge saved!", "बैज सेव हो गया!") : r === "shared" ? t("Sent!", "भेज दिया!") : "");
            }}
          >
            {t("Share my Street smart badge", "मेरा स्ट्रीट स्मार्ट बैज शेयर करें")}
          </Button>
        )}
        <p className="label h-4 text-center text-[0.62rem] text-good" aria-live="polite">
          {msg}
        </p>
      </div>
    </Screen>
  );
}
