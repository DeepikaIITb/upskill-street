"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { FizzSays } from "@/components/Fizz";
import { Model, Stage } from "@/components/Model";
import { Accent, Badge, Headline, Label, Screen, TopBar } from "@/components/ui";
import { BADGES, COURSE, getDay, isGraded, TOTAL_DAYS, type Day } from "@/lib/course";
import { shareBadge } from "@/lib/badgeImage";
import { useStore } from "@/lib/useStore";
import { WordSheet } from "@/components/WordSheet";
import { SkillStrip } from "@/components/Skills";
import { useT } from "@/lib/i18n";

type TileState = "done" | "next" | "missed" | "locked";

/** A word of the day as a card; tap it for the full explanation (and Fizz saying it). Locked until that day is done. */
function WordCard({ day, unlocked, onOpen }: { day: Day; unlocked: boolean; onOpen: () => void }) {
  const t = useT();
  const tech = day.tech!;
  if (!unlocked)
    return (
      <li className="grid h-20 place-items-center rounded-2xl border-2 border-dashed border-line text-center">
        <span className="label text-[0.58rem] text-muted">
          {t(`Day ${day.day}`, `दिन ${day.day}`)}
          <span className="mt-0.5 block font-mono text-base tracking-[0.3em] text-muted/60">???</span>
        </span>
      </li>
    );
  return (
    <li className="h-20">
      <button
        type="button"
        onClick={onOpen}
        aria-label={`${tech.term}: ${tech.full}. ${t("Tap for the full explanation.", "पूरी जानकारी के लिए टैप करें.")}`}
        className="squish flex h-full w-full flex-col justify-between rounded-2xl border-2 border-slate bg-[#1B232C] p-2.5 text-left shadow-stamp"
      >
        <span className="label flex w-full justify-between text-[0.52rem] text-[#F1E6D0]/60">
          {t(`Day ${day.day}`, `दिन ${day.day}`)}
          <span aria-hidden className="text-[0.8rem] text-[#F08A6B]">›</span>
        </span>
        <span className={`font-mono leading-tight font-bold text-[#F08A6B] ${tech.term.length > 11 ? "text-[0.68rem]" : "text-[0.8rem]"}`}>{tech.term}</span>
      </button>
    </li>
  );
}

function Tile({ n, state }: { n: number; state: TileState }) {
  const t = useT();
  const base = "relative grid aspect-square place-items-center rounded-full font-mono text-sm font-bold";
  const label = t.hi
    ? `दिन ${n}, ${{ done: "पूरा", next: "अभी खुला है", missed: "छूट गया, पूरा कीजिए", locked: "बंद" }[state]}`
    : `Day ${n}, ${{ done: "done", next: "open now", missed: "missed, catch up", locked: "locked" }[state]}`;
  const look = {
    done: `sphere sphere-coral text-white shadow-stamp ${n % 2 ? "-rotate-6" : "rotate-6"} after:absolute after:inset-[3px] after:rounded-full after:border after:border-dashed after:border-white/80`,
    next: "pulse border-2 border-coral bg-paper text-coral-ink",
    missed: "border-2 border-dashed border-muted text-slate",
    locked: "bg-slate/[0.07] text-muted",
  }[state];

  if (state === "locked")
    return (
      <li aria-label={label} className={`${base} ${look}`}>
        {n}
      </li>
    );
  return (
    <li>
      <Link href={`/day/${n}`} aria-label={label} className={`${base} ${look} transition-transform active:scale-90`}>
        {n}
      </Link>
    </li>
  );
}

function BadgeChip({ spec, earned, daysLeft, name }: { spec: (typeof BADGES)[number]; earned: boolean; daysLeft: number; name: string }) {
  const t = useT();
  const [msg, setMsg] = useState("");
  const inner = (
    <>
      <span
        className={`grid h-11 w-11 shrink-0 place-items-center rounded-full font-mono text-base font-bold ${earned ? "bg-coral text-white shadow-stamp" : "border-2 border-dashed border-muted text-muted"}`}
      >
        {spec.day}
      </span>
      <span className="min-w-0 text-left">
        <span className="block font-serif text-[1.05rem] font-bold italic leading-tight text-slate">{spec.title}</span>
        <span className="label mt-0.5 block text-[0.62rem] text-muted">{msg || (earned ? t("Tap to share on WhatsApp", "WhatsApp पर शेयर करने के लिए टैप करें") : t(`Unlocks in ${daysLeft} ${daysLeft === 1 ? "day" : "days"}`, `${daysLeft} दिन में खुलेगा`))}</span>
      </span>
    </>
  );
  const cls = "flex min-h-14 items-center gap-2.5 rounded-xl border-2 p-2";
  if (!earned) return <div className={`${cls} border-line`}>{inner}</div>;
  return (
    <button
      className={`${cls} border-slate bg-paper shadow-sticker transition-transform active:scale-95`}
      onClick={async () => {
        const r = await shareBadge(spec, name);
        setMsg(r === "downloaded" ? t("Saved!", "सेव हो गया!") : r === "shared" ? t("Sent!", "भेज दिया!") : "");
      }}
    >
      {inner}
    </button>
  );
}

export default function Progress() {
  const router = useRouter();
  const snap = useStore();
  const [openWord, setOpenWord] = useState<number | null>(null);
  const t = useT();

  useEffect(() => {
    if (snap && !snap.store.profile) router.replace("/");
  }, [snap, router]);

  if (!snap?.store.profile) return <Screen>{null}</Screen>;

  const { store, status } = snap;
  const name = store.profile!.firstName;
  const doneCount = status.completedCount;
  const graded = Object.values(store.done).filter((r) => {
    const d = getDay(r.day);
    return d && isGraded(d.task.type);
  });
  const right = graded.filter((r) => r.correct === true).length;
  const missions = Object.keys(store.missions).length;
  const words = COURSE.days.filter((d) => d.tech).map((d) => getDay(d.day, t.lang)!); // shown in the learner's language

  const tileState = (n: number): TileState => {
    if (store.done[n]) return "done";
    if (n > status.unlocked || !getDay(n)) return "locked";
    return n === status.next ? "next" : "missed";
  };

  const fizzLine =
    doneCount >= TOTAL_DAYS
      ? t("All fourteen. I'd high-five you but I'm a can.", "पूरे चौदह. हाई फ़ाइव देता, पर मैं तो एक कैन हूँ.")
      : status.streak.count >= 3
        ? t(`${status.streak.count} in a row. Lowkey impressive.`, `लगातार ${status.streak.count}. कमाल है.`)
        : doneCount === 0
          ? t("Every streak starts at zero. Even mine did.", "हर सिलसिला ज़ीरो से शुरू होता है. मेरा भी हुआ था.")
          : t("Small sips, every day. That's the trick.", "रोज़ थोड़ा थोड़ा. यही तरीक़ा है.");

  const stage = (
    <Stage
      model="rocket"
      kicker={t("Your street", "आपकी स्ट्रीट")}
      title={doneCount >= TOTAL_DAYS ? t("Lift-off. All 14 done.", "उड़ान भर ली. सारे 14 पूरे.") : t(`${doneCount} of ${TOTAL_DAYS} days done.`, `${TOTAL_DAYS} में से ${doneCount} दिन पूरे.`)}
      note={t(`${missions} ${missions === 1 ? "mission" : "missions"} ticked · ${words.filter((d) => store.done[d.day]).length} tech words learned`, `${missions} मिशन पूरे · ${words.filter((d) => store.done[d.day]).length} टेक शब्द सीखे`)}
      extras={["coin", "chip"]}
    />
  );

  return (
    <Screen stage={stage}>
      <TopBar
        right={
          <Link href="/today" className="label inline-flex min-h-11 items-center px-1 whitespace-nowrap text-muted max-[420px]:px-0 max-[420px]:tracking-[0.1em]! underline decoration-coral underline-offset-4">
            {t("Today", "आज")}
          </Link>
        }
      />

      <div className="flex shrink-0 items-start justify-between gap-3">
        <div>
          <Label>{t("Your street", "आपकी स्ट्रीट")}</Label>
          <p className="mt-1 flex items-end gap-2" aria-label={t(`${doneCount} of ${TOTAL_DAYS} days done`, `${TOTAL_DAYS} में से ${doneCount} दिन पूरे`)}>
            <span className="headline text-[5rem] leading-[0.8] text-coral-ink">{doneCount}</span>
            <span className="headline mb-1 text-2xl text-muted">/ {TOTAL_DAYS}</span>
            {/* phones get the rocket here, live (laptops see it big on the stage instead) */}
            <span className="-my-4 lg:hidden">
              <Model name="rocket" size={104} spin={0.5} />
            </span>
          </p>
          <Headline size="md" className="mt-3">
            {doneCount >= TOTAL_DAYS ? (
              t.hi ? <>आप तो <Accent>लेजेंड हैं.</Accent></> : <>Legend <Accent>status.</Accent></>
            ) : doneCount === 0 ? (
              t.hi ? <>आपकी स्ट्रीट <Accent>यहाँ से शुरू.</Accent></> : <>Your street starts <Accent>here.</Accent></>
            ) : t.hi ? (
              <>बस {TOTAL_DAYS - doneCount} <Accent>और बाक़ी.</Accent></>
            ) : (
              <>
                {TOTAL_DAYS - doneCount} more to <Accent>go.</Accent>
              </>
            )}
          </Headline>
          <p className="mt-1.5 font-mono text-xs text-muted">
            {right}/{graded.length} {t("spot on", "सही")} · 🎯 {missions} {t(missions === 1 ? "mission" : "missions", "मिशन")}
          </p>
        </div>
        <Badge value={status.streak.count} label={t("Streak", "लगातार")} size={80} tilt={6} />
      </div>

      <div className="flex min-h-0 flex-1 flex-col justify-center">
      <section className="street-3d shrink-0" aria-label={t("14 day map", "14 दिन का नक्शा")}>
        {[0, 1].map((w) => (
          <ol key={w} aria-label={t(`Week ${w + 1}`, `हफ़्ता ${w + 1}`)} className={`-mx-3 grid grid-cols-7 gap-1 ${w ? "mt-1" : ""}`}>
            {Array.from({ length: 7 }, (_, i) => w * 7 + i + 1)
              .filter((n) => n <= TOTAL_DAYS)
              .map((n) => (
                <Tile key={n} n={n} state={tileState(n)} />
              ))}
          </ol>
        ))}
      </section>

      <SkillStrip done={store.done} className="mt-6 shrink-0" />

      <section className="mt-6 shrink-0" aria-label={t("Your AI dictionary", "आपकी AI डिक्शनरी")}>
        <div className="flex items-baseline justify-between">
          <Label>{t("Your AI dictionary", "आपकी AI डिक्शनरी")}</Label>
          <span className="font-mono text-xs text-muted">
            {words.filter((d) => store.done[d.day]).length}/{words.length} · {t("tap to learn", "सीखने के लिए टैप करें")}
          </span>
        </div>
        <ul className="mt-2 grid grid-cols-3 gap-2">
          {words.map((d) => (
            <WordCard key={d.day} day={d} unlocked={!!store.done[d.day]} onOpen={() => setOpenWord(d.day)} />
          ))}
        </ul>
      </section>

      <section className="mt-6 flex shrink-0 flex-col gap-2.5" aria-label={t("Badges", "बैज")}>
        {BADGES.map((b) => (
          <BadgeChip key={b.day} spec={b} earned={!!store.done[b.day]} daysLeft={Math.max(1, b.day - doneCount)} name={name} />
        ))}
      </section>
      </div>

      <FizzSays className="pt-2" width={120} mood={status.streak.count >= 3 ? "happy" : "idle"}>
        {fizzLine}
      </FizzSays>
      {openWord && getDay(openWord)?.tech && <WordSheet day={getDay(openWord, t.lang)!} onClose={() => setOpenWord(null)} />}
    </Screen>
  );
}
