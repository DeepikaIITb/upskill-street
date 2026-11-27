"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Tilt } from "@/components/Depth";
import { FizzSays } from "@/components/Fizz";
import { LangSheet } from "@/components/Lang";
import { Mission } from "@/components/Mission";
import { Stage } from "@/components/Model";
import { Accent, Badge, ButtonLink, Screen, TopBar } from "@/components/ui";
import { COURSE, getDay, TOTAL_DAYS } from "@/lib/course";
import { istLabel, learningIndex, unlockTime } from "@/lib/schedule";
import { VISIT_GAP_MS } from "@/lib/progress";
import { useStore } from "@/lib/useStore";

export default function Today() {
  const router = useRouter();
  const snap = useStore();

  useEffect(() => {
    if (snap && !snap.store.profile) router.replace("/");
  }, [snap, router]);

  if (!snap?.store.profile) return <Screen>{null}</Screen>;

  const { store, status } = snap;
  const name = store.profile!.firstName;
  const { unlocked, next, isCatchUp, restingThisVisit, streak } = status;
  const finished = status.completedCount >= TOTAL_DAYS;
  const nextUnlock = unlocked < TOTAL_DAYS ? istLabel(unlockTime(COURSE.launch_date, unlocked + 1)) : null;

  // the big number on the ticket
  const ticketDay = next ?? Math.max(1, Math.min(unlocked || 1, TOTAL_DAYS));
  let kicker: string;
  let title: React.ReactNode;
  let sub: string;
  let cta: { href: string; text: string; ghost?: boolean } | null = null;
  let fizz: string;
  let missionDay: number | null = null; // show the mission card for this day

  if (unlocked === 0) {
    kicker = "Opens soon";
    title = <>Day 1 is almost <Accent>here.</Accent></>;
    sub = `Starts ${istLabel(unlockTime(COURSE.launch_date, 1))}. The whole society, together.`;
    fizz = "Doors open soon. Stretch your thumbs.";
  } else if (finished) {
    kicker = "All done";
    title = <>You finished the <Accent>street.</Accent></>;
    sub = "Grab your badge. You earned it.";
    cta = { href: "/progress", text: "See my badges" };
    fizz = "14 days. You did the thing. I'm fizzing.";
  } else if (!next) {
    kicker = "Done today";
    title = <>That&apos;s today <Accent>sorted.</Accent></>;
    sub = nextUnlock ? `Next one drops ${nextUnlock}.` : "See you tomorrow.";
    const doneToday = Object.values(store.done)
      .filter((r) => r.on === learningIndex())
      .map((r) => r.day);
    const review = doneToday.length ? Math.max(...doneToday) : null;
    cta = review ? { href: `/day/${review}`, text: `▶ Replay Day ${review}`, ghost: true } : { href: "/progress", text: "See my street", ghost: true };
    missionDay = review;
    fizz = review && store.missions[review] ? "Lesson and mission both done. Proper overachiever." : "Lesson done. One tiny mission left, then go touch some grass.";
  } else if (restingThisVisit) {
    kicker = "Nice run";
    title = <>That&apos;s two for <Accent>now.</Accent></>;
    // the break ends 30 min after the last finished lesson; the screen re-checks every minute and opens it by itself
    const back = new Date(store.visit.last + VISIT_GAP_MS).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
    sub = `Day ${next} opens for you at ${back}. Short break first.`;
    cta = { href: "/progress", text: "See my street", ghost: true };
    fizz = "Two in one go is plenty. Brains need snack breaks.";
  } else {
    // a day that opened before they joined isn't "missed", they're just new
    const joinedLate = isCatchUp && unlockTime(COURSE.launch_date, next).getTime() < new Date(store.profile!.joinedAt).getTime();
    title = getDay(next)?.title;
    cta = { href: `/day/${next}`, text: isCatchUp ? `Catch up on Day ${next}` : "Let's go" };
    if (joinedLate) {
      kicker = "Catching up";
      sub = `The street is on Day ${unlocked}. Two lessons a visit and you'll be level in no time.`;
      cta.text = status.completedCount === 0 ? "Start Day 1" : `On to Day ${next}`;
      fizz = `Welcome in, ${name}. You're not behind, you're just new.`;
    } else {
      kicker = isCatchUp ? "Catch-up" : "Today";
      sub = isCatchUp ? "Missed one? No drama. Your streak has a grace day." : "1 idea · 1 task · see what the street picked";
      fizz = isCatchUp ? "Happens to the best cans. One step at a time." : `Morning, ${name}. Three minutes. I'll time it. (I won't.)`;
    }
  }

  // a lesson finished today whose mission isn't ticked yet: keep it in view
  if (!missionDay) {
    const todays = Object.values(store.done).filter((r) => r.on === learningIndex() && !store.missions[r.day]).map((r) => r.day);
    if (todays.length) missionDay = Math.max(...todays);
  }

  // this week's habit row: which of the last 7 learning days had a lesson done
  const doneOn = new Set(Object.values(store.done).map((r) => r.on));
  const todayIdx = learningIndex();
  const week = Array.from({ length: 7 }, (_, i) => todayIdx - 6 + i);

  // laptop stage: today's tech word on the chip, or the streak coin once today is done
  const techDay = next ? getDay(next) : null;
  const stage = techDay?.tech ? (
    <Stage model="chip" kicker={`Day ${techDay.day} · today's tech word`} title={techDay.tech.term} note={techDay.tech.full} extras={["target", "bubble"]} />
  ) : (
    <Stage
      model="coin"
      kicker={finished ? "The whole street" : "Your streak"}
      title={finished ? "14 / 14 done." : `${streak.count} ${streak.count === 1 ? "day" : "days"} and counting.`}
      note={missionDay && !store.missions[missionDay] ? "One tiny mission left today. Two minutes, tops." : "Come back tomorrow for the next one."}
      extras={["target", "rocket"]}
    />
  );

  return (
    <Screen stage={stage}>
      <TopBar
        right={
          <Link href="/progress" className="label inline-flex min-h-11 items-center px-1 whitespace-nowrap text-muted max-[420px]:px-0 max-[420px]:tracking-[0.1em]! underline decoration-coral underline-offset-4">
            My street
          </Link>
        }
      />

      {/* the ticket: one focal point. Leans towards your finger in 3D; the streak and day number float above it */}
      <div className="rise-in mt-4 shrink-0">
      <Tilt className="-rotate-1 rounded-3xl border-2 border-slate bg-paper p-5 shadow-sticker">
        <span className="z-pop absolute -top-6 -right-3">
          <Badge value={streak.count} label="Streak" size={78} tilt={10} className="stamp-in" />
        </span>
        <p className="label text-coral-deep">{kicker}</p>
        <div className="mt-1 flex items-end gap-3 [transform-style:preserve-3d]">
          <span className="z-pop-sm headline inline-block text-[5.5rem] leading-[0.8] text-coral-ink [text-shadow:3px_4px_0_rgb(var(--shadow-color)/0.18)]" aria-label={`Day ${ticketDay}`}>
            {String(ticketDay).padStart(2, "0")}
          </span>
          <span className="label mb-1 text-muted">/ {TOTAL_DAYS}</span>
        </div>
        <h1 className="headline mt-3 text-[1.65rem]">{title}</h1>
        <p className="mt-2 text-[0.95rem] text-muted">{streak.graceUsedToday ? "Grace day in use. Finish one today to keep your streak." : sub}</p>

        {/* perforation */}
        <div aria-hidden className="relative -mx-5 my-4 border-t-2 border-dashed border-line">
          <span className="absolute -top-3 -left-3 h-6 w-6 rounded-full border-2 border-slate bg-beige" />
          <span className="absolute -top-3 -right-3 h-6 w-6 rounded-full border-2 border-slate bg-beige" />
        </div>

        <div className="flex items-center justify-between">
          <span className="label text-[0.65rem] text-muted">This week</span>
          <ol className="flex gap-1.5" aria-label={`${week.filter((d) => doneOn.has(d)).length} of the last 7 days done`}>
            {week.map((d) => (
              <li
                key={d}
                aria-hidden
                className={`h-4 w-4 rounded-full ${doneOn.has(d) ? "sphere sphere-coral" : d === todayIdx ? "border-2 border-coral" : "bg-slate/15"}`}
              />
            ))}
          </ol>
        </div>
        {next && !restingThisVisit && cta && !cta.ghost && (
          <ul className="mt-3 flex flex-wrap gap-2" aria-label="Today's lesson includes">
            {getDay(next)?.tech && <li className="rounded-full border-2 border-[#F08A6B]/50 bg-[#1B232C] px-3 py-0.5 font-mono text-[0.75rem] font-bold text-[#F08A6B]">⚙ Word of the day</li>}
            {getDay(next)?.target && (
              <li className="rounded-full border-2 border-slate px-3 py-0.5 text-[0.8rem] font-semibold text-slate">🎯 {getDay(next)!.target!.minutes}-min mission</li>
            )}
          </ul>
        )}
      </Tilt>
      </div>

      {missionDay && getDay(missionDay)?.target && <Mission day={getDay(missionDay)!} compact={!!next} className="rise-in mt-5" />}

      <FizzSays className="mt-auto" width={130} mood={finished || status.doneToday ? "happy" : "idle"}>
        {fizz}
      </FizzSays>

      <LangSheet />

      {cta && (
        <ButtonLink href={cta.href} variant={cta.ghost ? "ghost" : "primary"} className="mt-5 shrink-0">
          {cta.text}
        </ButtonLink>
      )}
    </Screen>
  );
}
