"use client";

import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { FizzSays } from "@/components/Fizz";
import { GuidedLesson } from "@/components/Guided";
import { StoryPlayer, VideoPlayer } from "@/components/know/Know";
import { PromptDemo } from "@/components/know/PromptDemo";
import { Pointer } from "@/components/Pointer";
import { See } from "@/components/See";
import { MissionStep } from "@/components/Mission";
import { TaskView } from "@/components/tasks/TaskView";
import { Stage } from "@/components/Model";
import { Accent, Button, Headline, Label, Screen, StepDots, TopBar } from "@/components/ui";
import { getDay, type TaskType } from "@/lib/course";
import { lessonPos } from "@/lib/topics";
import { canOpen, load, recordResult } from "@/lib/progress";
import { grade } from "@/lib/stats";
import { useT } from "@/lib/i18n";

type Step = "know" | "do" | "followup" | "mission" | "see";

/** Fizz's band on the Do step doubles as the one-line "how to do this" instruction. */
const DO_LINES: Record<TaskType, string> = {
  sort: "Swipe each card left or right. The buttons work too.",
  spot_error: "Tap the line that's lying 👆 then lock it in.",
  pick_prompt: "Tap the one you'd send, then lock it in.",
  try_it: "Copy it, try it in any AI app, then rate it.",
  poll: "Tap the one that's most you. No wrong answers.",
  reflect: "Type one line, then hit Share. Grammar not graded.",
  quiz: "Tap an answer. You'll know instantly.",
};
const DO_LINES_HI: Record<TaskType, string> = {
  sort: "हर कार्ड को बाएँ या दाएँ स्वाइप कीजिए. बटन भी काम करते हैं.",
  spot_error: "जो लाइन झूठ बोल रही है उस पर टैप कीजिए 👆 फिर पक्का कीजिए.",
  pick_prompt: "जो आप भेजेंगी उस पर टैप कीजिए, फिर पक्का कीजिए.",
  try_it: "कॉपी कीजिए, किसी भी AI app में ट्राई कीजिए, फिर रेटिंग दीजिए.",
  poll: "जो आप पर सबसे ज़्यादा फ़िट बैठे, उस पर टैप कीजिए. कोई ग़लत जवाब नहीं.",
  reflect: "एक लाइन लिखिए, फिर शेयर दबाइए. ग्रामर के नंबर नहीं कटेंगे.",
  quiz: "एक जवाब पर टैप कीजिए. तुरंत पता चल जाएगा.",
};

export default function DayPage() {
  const router = useRouter();
  const params = useParams<{ n: string }>();
  const n = Number(params.n);
  const t = useT();
  const base = getDay(n); // English, stable: drives the page logic and the audio check
  const day = useMemo(() => (base ? getDay(n, t.lang) : undefined), [base, n, t.lang]); // what's on screen

  const [step, setStep] = useState<Step | null>(null);
  const [answer, setAnswer] = useState<unknown>(null);
  const [follow, setFollow] = useState<unknown>(null);
  const [correct, setCorrect] = useState<boolean | null>(null);
  const [revisit, setRevisit] = useState(false); // this day was already done before
  const [practice, setPractice] = useState(false); // re-doing the task: shown, never saved
  const [saved, setSaved] = useState<{ answer: unknown; correct: boolean | null } | null>(null);
  const [storyDone, setStoryDone] = useState(false);
  const [preview, setPreview] = useState(false); // committee preview from /admin: any day, nothing saved

  useEffect(() => {
    // ?preview=1 works only after the admin passcode was accepted in this tab
    if (new URLSearchParams(window.location.search).has("preview") && sessionStorage.getItem("us:admin")) {
      if (!base) {
        router.replace("/admin");
        return;
      }
      // moving Day 1 → Day 2 keeps this page mounted, so clear the last day's answer
      setAnswer(null);
      setFollow(null);
      setCorrect(null);
      setStoryDone(false);
      setPreview(true);
      setPractice(true);
      setStep("know");
      return;
    }
    const s = load();
    if (!s.profile) {
      router.replace("/");
      return;
    }
    if (!base || !canOpen(n)) {
      router.replace("/today");
      return;
    }
    const prev = s.done[n];
    if (prev) {
      setAnswer(prev.answer);
      setFollow(prev.followup);
      setCorrect(prev.correct);
      setRevisit(true);
      setSaved({ answer: prev.answer, correct: prev.correct });
      setStep("see");
    } else setStep("know");
  }, [n, base, router]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [step]);

  const onStoryEnd = useCallback(() => setStoryDone(true), []);

  if (!day || !base || !step) return <Screen>{null}</Screen>;
  // Sort: spell out what each swipe direction means, and that there is a right answer (it isn't an opinion poll).
  const sortLabels = day.task.type === "sort" ? (day.task.labels ?? { good: t("Good for AI", "AI के लिए सही"), bad: t("Not for AI", "AI के लिए नहीं") }) : null;
  const doLine = sortLabels
    ? t(
        `Swipe right → if "${sortLabels.good}", left ← if "${sortLabels.bad}". Each card has a right answer.`,
        `"${sortLabels.good}" हो तो दाएँ → स्वाइप, "${sortLabels.bad}" हो तो बाएँ ←. हर कार्ड का एक सही जवाब है.`,
      )
    : (t.hi ? DO_LINES_HI : DO_LINES)[day.task.type];

  const finish = (a: unknown, followup?: unknown) => {
    const c = grade(day, a);
    if (!practice) {
      recordResult({ day: day.day, answer: a, followup, correct: c });
    }
    if (!practice || preview) setFollow(followup ?? null);
    setCorrect(c);
    // first time through (or admin preview): the mission gets its own screen before the result
    setStep(day.target && (!practice || preview) ? "mission" : "see");
  };

  const onTaskDone = (a: unknown) => {
    setAnswer(a);
    if (day.followup && (!practice || preview)) setStep("followup");
    else finish(a);
  };

  // reviewing a finished day
  const watchAgain = () => {
    setStoryDone(false);
    setPractice(true);
    setStep("know");
  };
  const tryAgain = () => {
    setPractice(true);
    setStep("do");
  };
  const backToResult = () => {
    if (saved) {
      setAnswer(saved.answer);
      setCorrect(saved.correct);
    }
    setStep("see");
  };

  // "Learn AI · Lesson 2 of 15": where this lesson sits on its topic's path
  const lp = lessonPos(day.day);
  const lessonLabel = t(`${lp.topic.title.en} · Lesson ${lp.pos} of ${lp.total}`, `${lp.topic.title.hi} · पाठ ${lp.pos} / ${lp.total}`);

  const stepIndex = step === "know" ? 0 : step === "see" || step === "mission" ? 2 : 1;
  const hasVideo = !!day.video_url?.trim();

  // laptop stage follows the three steps: learn (chat bubble) → do (target) → see (coin)
  const stage =
    step === "know" ? (
      <Stage model="bubble" kicker={t(`Lesson ${lp.pos} · 1 idea`, `पाठ ${lp.pos} · 1 आइडिया`)} title={day.title} note={day.tech ? t(`Word of the day: ${day.tech.term}`, `आज का शब्द: ${day.tech.term}`) : undefined} />
    ) : step === "mission" ? (
      <Stage model="target" kicker={t(`Lesson ${lp.pos} · your mission`, `पाठ ${lp.pos} · आपका मिशन`)} title={day.target?.title ?? ""} note={t("Do it today. It only takes a couple of minutes.", "आज ही कीजिए. बस दो मिनट लगेंगे.")} />
    ) : step === "see" ? (
      <Stage model="coin" kicker={t(`Lesson ${lp.pos} · done`, `पाठ ${lp.pos} · पूरा`)} title={t.hi ? <>स्ट्रीट पर एक <Accent>और दिन.</Accent></> : <>Another one on the <Accent>street.</Accent></>} note={day.target ? t(`Mission: ${day.target.title}`, `मिशन: ${day.target.title}`) : undefined} />
    ) : (
      <Stage model="target" kicker={t(`Lesson ${lp.pos} · your turn`, `पाठ ${lp.pos} · आपकी बारी`)} title={t("One quick task.", "एक छोटा सा टास्क.")} note={t("No wrong way to try. Fizz has your back.", "ट्राई करने का कोई ग़लत तरीक़ा नहीं. फ़िज़ आपके साथ है.")} />
    );

  // the guided layout replaces the story and the task; the mission and the result stay as they are
  if (day.guided && (step === "know" || step === "do" || step === "followup"))
    return <GuidedLesson key={`${day.day}-${t.lang}`} day={day} lang={t.lang} tag={lessonLabel} onDone={(a) => finish(a)} onClose={() => router.push("/today")} />;

  return (
    <Screen stage={stage}>
      <TopBar right={<StepDots step={stepIndex} />} />
      {step !== "know" && step !== "mission" && (
        <Label className="shrink-0">
          {lessonLabel}
        </Label>
      )}

      {step === "know" && (
        <div className="rise-in flex min-h-0 flex-1 flex-col">
          {hasVideo ? (
            <>
              <Label className="shrink-0">
                {lessonLabel}
              </Label>
              <Headline size="md" className="mt-1 mb-3 shrink-0">
                {day.title}
              </Headline>
              <VideoPlayer url={day.video_url!} title={day.title} />
              <FizzSays className="mt-auto" width={72}>
                {t("About a minute. Less than a chai cooling down.", "बस एक मिनट. चाय ठंडी होने से भी कम.")}
              </FizzSays>
            </>
          ) : day.demo === "prompt" ? (
            <PromptDemo key={day.day} onEnd={onStoryEnd} />
          ) : (
            <StoryPlayer key={day.day} day={day.day} title={base.title} cards={base.cards} tech={base.tech} shown={{ title: day.title, cards: day.cards, tech: day.tech }} onEnd={onStoryEnd} />
          )}
          {revisit ? (
            <div className="mt-3 flex shrink-0 gap-2">
              <Button variant="ghost" className="flex-1 !px-3" onClick={backToResult}>
                {t("My result", "मेरा नतीजा")}
              </Button>
              <Button className={`flex-1 !px-3 ${storyDone ? "cta-nudge" : ""}`} onClick={() => setStep("do")}>
                ↻ {t("Try again", "फिर से करें")}
              </Button>
            </div>
          ) : hasVideo || storyDone ? (
            <div className="relative mt-3 shrink-0">
              <Button className="cta-nudge" onClick={() => setStep("do")}>
                {t("Start the task →", "टास्क शुरू करें →")}
              </Button>
              {/* the story is over: point at what to press next */}
              {storyDone && <Pointer className="right-6 -top-[3.6rem]" side="above" />}
            </div>
          ) : day.demo ? null : (
            <Button variant="ghost" className="mt-3 shrink-0" onClick={() => setStep("do")}>
              {t("Skip to the task", "सीधे टास्क पर जाएँ")}
            </Button>
          )}
        </div>
      )}

      {(step === "do" || step === "followup") && (
        <div key={step} className="rise-in mt-1 flex min-h-0 flex-1 flex-col">
          <Headline size="md" className="shrink-0 pr-16">
            {step === "do" ? day.task.prompt : day.followup!.prompt}
          </Headline>
          {/* Fizz up top so the controls stay in the thumb zone at the bottom */}
          <FizzSays className="-mt-10 mb-3" width={68}>
            {step === "do" ? (preview ? `${t("Admin preview, nothing is saved.", "एडमिन प्रीव्यू, कुछ सेव नहीं होगा.")} ${doLine}` : practice ? `${t("Practice round, nothing is saved.", "प्रैक्टिस राउंड, कुछ सेव नहीं होगा.")} ${doLine}` : doLine) : t("Last one. Tap what fits, no wrong answers.", "बस आख़िरी. जो सही लगे उस पर टैप कीजिए, कोई ग़लत जवाब नहीं.")}
          </FizzSays>
          <div className="flex min-h-0 flex-1 flex-col">
            {step === "do" ? <TaskView task={day.task} onDone={onTaskDone} /> : <TaskView task={day.followup!} onDone={(f) => finish(answer, f)} />}
          </div>
        </div>
      )}

      {step === "mission" && <MissionStep day={day} preview={preview} onNext={() => setStep("see")} />}

      {step === "see" && (
        <See
          day={day}
          answer={answer}
          followup={follow}
          correct={correct}
          revisit={revisit}
          practice={practice && answer !== saved?.answer}
          preview={preview}
          onPreviewAgain={preview ? () => { setStoryDone(false); setStep("know"); } : undefined}
          onWatchAgain={revisit ? watchAgain : undefined}
          onTryAgain={revisit ? tryAgain : undefined}
        />
      )}
    </Screen>
  );
}
