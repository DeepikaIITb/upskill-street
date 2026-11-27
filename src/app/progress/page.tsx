"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { FizzSays } from "@/components/Fizz";
import { Model, Stage } from "@/components/Model";
import { Accent, Badge, Headline, Label, Screen, TopBar } from "@/components/ui";
import { BADGES, COURSE, getDay, isGraded, TOTAL_DAYS, type Tech } from "@/lib/course";
import { shareBadge } from "@/lib/badgeImage";
import { useStore } from "@/lib/useStore";

type TileState = "done" | "next" | "missed" | "locked";

/** A tech word as a 3D card: tap to flip between the word and what it means. Locked until that day is done. */
function WordCard({ tech, day, unlocked }: { tech: Tech; day: number; unlocked: boolean }) {
  const [flipped, setFlipped] = useState(false);
  if (!unlocked)
    return (
      <li className="grid h-20 place-items-center rounded-2xl border-2 border-dashed border-line text-center">
        <span className="label text-[0.58rem] text-muted">
          Day {day}
          <span className="mt-0.5 block font-mono text-base tracking-[0.3em] text-muted/60">???</span>
        </span>
      </li>
    );
  return (
    <li className="h-20 [perspective:700px]">
      <button
        type="button"
        onClick={() => setFlipped((f) => !f)}
        aria-label={`${tech.term}: ${tech.full}. ${flipped ? tech.body : "Tap to see what it means."}`}
        className="relative h-full w-full transition-transform duration-500 [transform-style:preserve-3d]"
        style={{ transform: flipped ? "rotateY(180deg)" : undefined }}
      >
        <span className="absolute inset-0 flex flex-col justify-between rounded-2xl border-2 border-slate bg-[#1B232C] p-2.5 text-left shadow-stamp [backface-visibility:hidden]">
          <span className="label text-[0.52rem] text-[#F1E6D0]/60">Day {day}</span>
          <span className={`font-mono leading-tight font-bold text-[#F08A6B] ${tech.term.length > 11 ? "text-[0.68rem]" : "text-[0.8rem]"}`}>{tech.term}</span>
        </span>
        <span className="absolute inset-0 flex items-center rounded-2xl border-2 border-slate bg-paper p-2.5 text-left shadow-stamp [backface-visibility:hidden] [transform:rotateY(180deg)]">
          <span className="font-serif text-[0.82rem] leading-tight font-bold text-slate italic">{tech.full}</span>
        </span>
      </button>
    </li>
  );
}

function Tile({ n, state }: { n: number; state: TileState }) {
  const base = "relative grid aspect-square place-items-center rounded-full font-mono text-sm font-bold";
  const label = `Day ${n}, ${{ done: "done", next: "open now", missed: "missed, catch up", locked: "locked" }[state]}`;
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
        <span className="label mt-0.5 block text-[0.62rem] text-muted">{msg || (earned ? "Tap to share on WhatsApp" : `Unlocks in ${daysLeft} ${daysLeft === 1 ? "day" : "days"}`)}</span>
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
        setMsg(r === "downloaded" ? "Saved!" : r === "shared" ? "Sent!" : "");
      }}
    >
      {inner}
    </button>
  );
}

export default function Progress() {
  const router = useRouter();
  const snap = useStore();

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
  const words = COURSE.days.filter((d) => d.tech);

  const tileState = (n: number): TileState => {
    if (store.done[n]) return "done";
    if (n > status.unlocked || !getDay(n)) return "locked";
    return n === status.next ? "next" : "missed";
  };

  const fizzLine =
    doneCount >= TOTAL_DAYS
      ? "All fourteen. I'd high-five you but I'm a can."
      : status.streak.count >= 3
        ? `${status.streak.count} in a row. Lowkey impressive.`
        : doneCount === 0
          ? "Every streak starts at zero. Even mine did."
          : "Small sips, every day. That's the trick.";

  const stage = (
    <Stage
      model="rocket"
      kicker="Your street"
      title={doneCount >= TOTAL_DAYS ? "Lift-off. All 14 done." : `${doneCount} of ${TOTAL_DAYS} days done.`}
      note={`${missions} ${missions === 1 ? "mission" : "missions"} ticked · ${words.filter((d) => store.done[d.day]).length} tech words learned`}
      extras={["coin", "chip"]}
    />
  );

  return (
    <Screen stage={stage}>
      <TopBar
        right={
          <Link href="/today" className="label inline-flex min-h-11 items-center px-1 text-muted underline decoration-coral underline-offset-4">
            Today
          </Link>
        }
      />

      <div className="flex shrink-0 items-start justify-between gap-3">
        <div>
          <Label>Your street</Label>
          <p className="mt-1 flex items-end gap-2" aria-label={`${doneCount} of ${TOTAL_DAYS} days done`}>
            <span className="headline text-[5rem] leading-[0.8] text-coral-ink">{doneCount}</span>
            <span className="headline mb-1 text-2xl text-muted">/ {TOTAL_DAYS}</span>
            {/* phones get the rocket here, live (laptops see it big on the stage instead) */}
            <span className="-my-4 lg:hidden">
              <Model name="rocket" size={104} spin={0.5} />
            </span>
          </p>
          <Headline size="md" className="mt-3">
            {doneCount >= TOTAL_DAYS ? (
              <>
                Legend <Accent>status.</Accent>
              </>
            ) : doneCount === 0 ? (
              <>
                Your street starts <Accent>here.</Accent>
              </>
            ) : (
              <>
                {TOTAL_DAYS - doneCount} more to <Accent>go.</Accent>
              </>
            )}
          </Headline>
          <p className="mt-1.5 font-mono text-xs text-muted">
            {right}/{graded.length} spot on · 🎯 {missions} {missions === 1 ? "mission" : "missions"}
          </p>
        </div>
        <Badge value={status.streak.count} label="Streak" size={80} tilt={6} />
      </div>

      <div className="flex min-h-0 flex-1 flex-col justify-center">
      <section className="street-3d shrink-0" aria-label="14 day map">
        {[0, 1].map((w) => (
          <ol key={w} aria-label={`Week ${w + 1}`} className={`-mx-3 grid grid-cols-7 gap-1 ${w ? "mt-1" : ""}`}>
            {Array.from({ length: 7 }, (_, i) => w * 7 + i + 1)
              .filter((n) => n <= TOTAL_DAYS)
              .map((n) => (
                <Tile key={n} n={n} state={tileState(n)} />
              ))}
          </ol>
        ))}
      </section>

      <section className="mt-6 shrink-0" aria-label="Your AI dictionary">
        <div className="flex items-baseline justify-between">
          <Label>Your AI dictionary</Label>
          <span className="font-mono text-xs text-muted">
            {words.filter((d) => store.done[d.day]).length}/{words.length} · tap to flip
          </span>
        </div>
        <ul className="mt-2 grid grid-cols-3 gap-2">
          {words.map((d) => (
            <WordCard key={d.day} tech={d.tech!} day={d.day} unlocked={!!store.done[d.day]} />
          ))}
        </ul>
      </section>

      <section className="mt-6 flex shrink-0 flex-col gap-2.5" aria-label="Badges">
        {BADGES.map((b) => (
          <BadgeChip key={b.day} spec={b} earned={!!store.done[b.day]} daysLeft={Math.max(1, b.day - doneCount)} name={name} />
        ))}
      </section>
      </div>

      <FizzSays className="pt-2" width={120} mood={status.streak.count >= 3 ? "happy" : "idle"}>
        {fizzLine}
      </FizzSays>
    </Screen>
  );
}
