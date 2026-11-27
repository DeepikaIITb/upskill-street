"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { FizzSays } from "@/components/Fizz";
import { LangSheet } from "@/components/Lang";
import { FeedbackSheet } from "@/components/FeedbackSheet";
import { Mission } from "@/components/Mission";
import { Stage } from "@/components/Model";
import { Accent, ButtonLink, Screen, TopBar } from "@/components/ui";
import { COURSE, getDay as getDayIn, TOTAL_DAYS } from "@/lib/course";
import { istLabel, learningIndex, unlockTime } from "@/lib/schedule";
import { feedbackDue, VISIT_GAP_MS } from "@/lib/progress";
import { useStore } from "@/lib/useStore";
import { useT } from "@/lib/i18n";
import { useVoiceLang } from "@/lib/voice";

export default function Today() {
  const router = useRouter();
  const snap = useStore();
  const t = useT();
  const [chosenLang] = useVoiceLang();
  const [fbClosed, setFbClosed] = useState(false);
  const getDay = (n: number) => getDayIn(n, t.lang); // lesson text in the learner's language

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
    kicker = t("Opens soon", "जल्द शुरू");
    title = t.hi ? <>दिन 1 बस <Accent>आने वाला है.</Accent></> : <>Day 1 is almost <Accent>here.</Accent></>;
    sub = t(`Starts ${istLabel(unlockTime(COURSE.launch_date, 1))}. The whole society, together.`, `${istLabel(unlockTime(COURSE.launch_date, 1))} शुरू होगा. पूरी सोसाइटी एक साथ.`);
    fizz = t("Doors open soon. Stretch your thumbs.", "दरवाज़े जल्द खुलेंगे. अंगूठे तैयार रखिए.");
  } else if (finished) {
    kicker = t("All done", "सब पूरा");
    title = t.hi ? <>आपने पूरी स्ट्रीट <Accent>पार कर ली.</Accent></> : <>You finished the <Accent>street.</Accent></>;
    sub = t("Grab your badge. You earned it.", "अपना बैज लीजिए. आपने कमाया है.");
    cta = { href: "/done", text: t("See what I learned", "देखिए मैंने क्या सीखा") };
    fizz = t("14 days. You did the thing. I'm fizzing.", "14 दिन. आपने कर दिखाया. मैं तो उछल रहा हूँ.");
  } else if (!next) {
    kicker = t("Done today", "आज का हो गया");
    title = t.hi ? <>आज का काम <Accent>पूरा.</Accent></> : <>That&apos;s today <Accent>sorted.</Accent></>;
    sub = nextUnlock ? t(`Next one drops ${nextUnlock}.`, `अगला ${nextUnlock} खुलेगा.`) : t("See you tomorrow.", "कल मिलते हैं.");
    const doneToday = Object.values(store.done)
      .filter((r) => r.on === learningIndex())
      .map((r) => r.day);
    const review = doneToday.length ? Math.max(...doneToday) : null;
    cta = review ? { href: `/day/${review}`, text: t(`▶ Replay Day ${review}`, `▶ दिन ${review} फिर से देखें`), ghost: true } : { href: "/progress", text: t("See my street", "मेरी स्ट्रीट देखें"), ghost: true };
    missionDay = review;
    fizz = review && store.missions[review] ? t("Lesson and mission both done. Proper overachiever.", "लेसन और मिशन दोनों पूरे. आप तो टॉपर निकले.") : t("Lesson done. One tiny mission left, then go touch some grass.", "लेसन पूरा. बस एक छोटा सा मिशन बाक़ी, फिर थोड़ा आराम कीजिए.");
  } else if (restingThisVisit) {
    kicker = t("Nice run", "बढ़िया");
    title = t.hi ? <>अभी के लिए <Accent>दो काफ़ी हैं.</Accent></> : <>That&apos;s two for <Accent>now.</Accent></>;
    // the break ends 30 min after the last finished lesson; the screen re-checks every minute and opens it by itself
    const back = new Date(store.visit.last + VISIT_GAP_MS).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
    sub = t(`Day ${next} opens for you at ${back}. Short break first.`, `दिन ${next} आपके लिए ${back} पर खुलेगा. पहले एक छोटा ब्रेक.`);
    cta = { href: "/progress", text: t("See my street", "मेरी स्ट्रीट देखें"), ghost: true };
    fizz = t("Two in one go is plenty. Brains need snack breaks.", "एक बार में दो काफ़ी हैं. दिमाग़ को भी चाय ब्रेक चाहिए.");
  } else {
    // a day that opened before they joined isn't "missed", they're just new
    const joinedLate = isCatchUp && unlockTime(COURSE.launch_date, next).getTime() < new Date(store.profile!.joinedAt).getTime();
    title = getDay(next)?.title;
    cta = { href: `/day/${next}`, text: isCatchUp ? t(`Catch up on Day ${next}`, `दिन ${next} पूरा करें`) : t("Let's go", "चलिए शुरू करें") };
    if (joinedLate) {
      kicker = t("Catching up", "बराबरी पर आइए");
      sub = t(`The street is on Day ${unlocked}. Two lessons a visit and you'll be level in no time.`, `स्ट्रीट अभी दिन ${unlocked} पर है. हर बार दो लेसन, और आप जल्दी बराबर हो जाएँगे.`);
      cta.text = status.completedCount === 0 ? t("Start Day 1", "दिन 1 शुरू करें") : t(`On to Day ${next}`, `दिन ${next} पर चलें`);
      fizz = t(`Welcome in, ${name}. You're not behind, you're just new.`, `स्वागत है, ${name}. आप पीछे नहीं हैं, बस नए हैं.`);
    } else {
      kicker = isCatchUp ? t("Catch-up", "छूटा हुआ") : t("Today", "आज");
      sub = isCatchUp ? t("Missed one? No drama. Your streak has a grace day.", "एक छूट गया? कोई बात नहीं. आपको एक दिन की छूट मिलती है.") : t("1 idea · 1 task · see what the street picked", "1 आइडिया · 1 टास्क · देखिए स्ट्रीट ने क्या चुना");
      fizz = isCatchUp ? t("Happens to the best cans. One step at a time.", "ऐसा सबके साथ होता है. एक एक क़दम.") : t(`Morning, ${name}. Three minutes. I'll time it. (I won't.)`, `नमस्ते ${name}. बस तीन मिनट. मैं टाइम देखूँगा. (नहीं देखूँगा.)`);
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
    <Stage model="chip" kicker={t(`Day ${techDay.day} · word of the day`, `दिन ${techDay.day} · आज का शब्द`)} title={techDay.tech.term} note={techDay.tech.full} />
  ) : (
    <Stage
      model="coin"
      kicker={finished ? t("The whole street", "पूरी स्ट्रीट") : t("Your streak", "लगातार दिन")}
      title={finished ? t("14 / 14 done.", "14 / 14 पूरे.") : t(`${streak.count} ${streak.count === 1 ? "day" : "days"} and counting.`, `${streak.count} दिन, और गिनती जारी.`)}
      note={missionDay && !store.missions[missionDay] ? t("One tiny mission left today. Two minutes, tops.", "आज बस एक छोटा मिशन बाक़ी. ज़्यादा से ज़्यादा दो मिनट.") : t("Come back tomorrow for the next one.", "अगले के लिए कल आइए.")}
    />
  );

  return (
    <Screen stage={stage}>
      <TopBar
        right={
          <Link href="/progress" className="label inline-flex min-h-11 items-center px-1 whitespace-nowrap text-muted max-[420px]:px-0 max-[420px]:tracking-[0.1em]! underline decoration-coral underline-offset-4">
            {t("My street", "मेरी स्ट्रीट")}
          </Link>
        }
      />

      {/* the ticket: one focal point */}
      <div className="rise-in mt-4 shrink-0 rounded-3xl border-2 border-slate bg-paper p-5">
        <div className="flex items-center justify-between">
          <p className="label text-coral-deep">{kicker}</p>
          {streak.count > 0 && <p className="label text-[0.65rem] text-muted">🔥 {t(`${streak.count} in a row`, `लगातार ${streak.count}`)}</p>}
        </div>
        <div className="mt-1 flex items-end gap-3">
          <span className="headline inline-block text-[5rem] leading-[0.8] text-coral-ink" aria-label={`Day ${ticketDay}`}>
            {String(ticketDay).padStart(2, "0")}
          </span>
          <span className="label mb-1 text-muted">/ {TOTAL_DAYS}</span>
        </div>
        <h1 className="headline mt-3 text-[1.65rem]">{title}</h1>
        <p className="mt-2 text-[0.95rem] text-muted">{streak.graceUsedToday ? t("Grace day in use. Finish one today to keep your streak.", "आज छूट वाला दिन है. सिलसिला बनाए रखने के लिए आज एक पूरा कीजिए.") : sub}</p>

        <div className="mt-4 flex items-center justify-between border-t border-line pt-3">
          <span className="label text-[0.65rem] text-muted">{t("This week", "इस हफ़्ते")}</span>
          <ol className="flex gap-1.5" aria-label={`${week.filter((d) => doneOn.has(d)).length} of the last 7 days done`}>
            {week.map((d) => (
              <li
                key={d}
                aria-hidden
                className={`h-3.5 w-3.5 rounded-full ${doneOn.has(d) ? "bg-coral" : d === todayIdx ? "border-2 border-coral" : "bg-slate/15"}`}
              />
            ))}
          </ol>
        </div>
      </div>

      {/* a mission waiting: it takes Fizz's spot, folded, so the screen never needs scrolling */}
      {missionDay && getDay(missionDay)?.target ? (
        <Mission day={getDay(missionDay)!} compact className="rise-in mt-auto" />
      ) : (
        <FizzSays className="mt-auto" width={130} mood={finished || status.doneToday ? "happy" : "idle"}>
          {fizz}
        </FizzSays>
      )}

      <LangSheet />
      {/* finished Day 1, 3, 7 or 14 but left before the feedback question: ask once here */}
      {chosenLang && !fbClosed && feedbackDue(store) && <FeedbackSheet day={feedbackDue(store)!} onClose={() => setFbClosed(true)} />}

      {cta && (
        <ButtonLink href={cta.href} variant={cta.ghost ? "ghost" : "primary"} className="mt-5 shrink-0">
          {cta.text}
        </ButtonLink>
      )}
    </Screen>
  );
}
