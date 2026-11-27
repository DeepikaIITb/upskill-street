"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Confetti } from "@/components/Confetti";
import { FizzSays } from "@/components/Fizz";
import { Stage } from "@/components/Model";
import { Accent, Badge, Button, Label, Screen, TopBar } from "@/components/ui";
import { shareBadge } from "@/lib/badgeImage";
import { BADGES, COURSE, getDay, TOTAL_DAYS } from "@/lib/course";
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
      extras={["chip", "target"]}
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

      <section className="mt-5 shrink-0" aria-labelledby="can-title">
        <h2 id="can-title" className="label text-muted">
          {t("What you can do now", "अब आप ये कर सकते हैं")}
        </h2>
        <ul className="stagger mt-2 flex flex-col gap-2">
          {skills.map(({ skill, got, total, unlocked: on }) => (
            <li key={skill.id} className={`flex items-start gap-3 rounded-2xl border-2 px-3.5 py-2.5 ${on ? "border-slate bg-paper shadow-stamp" : "border-dashed border-line"}`}>
              <span aria-hidden className={`text-[1.4rem] leading-none ${on ? "" : "opacity-50 grayscale"}`}>
                {skill.icon}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-2">
                  <span className={`font-bold leading-tight ${on ? "text-slate" : "text-muted"}`}>{t.hi ? skill.title.hi : skill.title.en}</span>
                  <span className={`label shrink-0 text-[0.58rem] ${on ? "text-good" : "text-muted"}`}>{on ? t("✓ unlocked", "✓ खुल गई") : `${got}/${total}`}</span>
                </span>
                <span className="mt-0.5 block text-[0.86rem] leading-snug text-muted">{t.hi ? skill.line.hi : skill.line.en}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-5 shrink-0" aria-labelledby="did-title">
        <h2 id="did-title" className="label text-muted">
          {t(`What you actually did · ${missionDays.length} missions`, `आपने असल में क्या किया · ${missionDays.length} मिशन`)}
        </h2>
        {missionDays.length ? (
          <ul className="mt-2 flex flex-col gap-1.5">
            {missionDays.map((n) => (
              <li key={n} className="flex items-start gap-2.5 text-[0.95rem] leading-snug text-slate">
                <span aria-hidden className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-coral text-[0.65rem] font-bold text-white">
                  ✓
                </span>
                <span>
                  <span className="font-mono text-[0.75rem] text-muted">{t(`Day ${n}`, `दिन ${n}`)} · </span>
                  {getDay(n, t.lang)?.target?.title}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-1 text-[0.92rem] text-muted">{t("Tick a day's mission and it shows up here.", "किसी दिन का मिशन पूरा कीजिए, वो यहाँ दिखेगा.")}</p>
        )}
      </section>

      {oneThing && (
        <section className="mt-5 shrink-0 -rotate-1 rounded-2xl border-2 border-slate bg-band px-4 py-3 text-navy shadow-sticker">
          <p className="label text-[0.6rem] text-navy/80">{t("Your one thing (Day 14)", "आपकी एक बात (दिन 14)")}</p>
          <p className="mt-1 font-serif text-[1.15rem] leading-snug font-bold italic">“{oneThing}”</p>
        </section>
      )}

      {words.length > 0 && (
        <section className="mt-5 shrink-0" aria-labelledby="words-title">
          <h2 id="words-title" className="label text-muted">
            {t(`Your AI words · ${words.length} of 14`, `आपके AI शब्द · 14 में से ${words.length}`)}
          </h2>
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {words.map((w) => (
              <li key={w} className="rounded-full bg-[#1B232C] px-2.5 py-1 font-mono text-[0.72rem] font-bold text-[#F08A6B]">
                {w}
              </li>
            ))}
          </ul>
        </section>
      )}

      <FizzSays className="mt-5" width={96} mood="happy">
        {finished
          ? t("You came for 3 minutes a day. You left with a habit. Go show the street.", "आप रोज़ 3 मिनट के लिए आए थे. और एक आदत लेकर जा रहे हैं. अब स्ट्रीट को दिखाइए.")
          : t("Every day you finish fills up a skill. Keep going.", "हर पूरा दिन किसी स्किल को भरता है. ऐसे ही चलते रहिए.")}
      </FizzSays>

      <div className="mt-4 flex shrink-0 flex-col gap-2">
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
