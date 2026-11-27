"use client";

import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { FizzSays } from "@/components/Fizz";
import { StoryPlayer, VideoPlayer } from "@/components/know/Know";
import { See } from "@/components/See";
import { TaskView } from "@/components/tasks/TaskView";
import { Stage } from "@/components/Model";
import { Accent, Button, Headline, Label, Screen, StepDots, TopBar } from "@/components/ui";
import { getDay, TOTAL_DAYS, type TaskType } from "@/lib/course";
import { canOpen, load, recordResult } from "@/lib/progress";
import { grade } from "@/lib/stats";

type Step = "know" | "do" | "followup" | "see";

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

export default function DayPage() {
  const router = useRouter();
  const params = useParams<{ n: string }>();
  const n = Number(params.n);
  const day = getDay(n);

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
      if (!day) {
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
    if (!day || !canOpen(n, s)) {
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
  }, [n, day, router]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [step]);

  const onStoryEnd = useCallback(() => setStoryDone(true), []);

  if (!day || !step) return <Screen>{null}</Screen>;

  const finish = (a: unknown, followup?: unknown) => {
    const c = grade(day, a);
    if (!practice) {
      recordResult({ day: day.day, answer: a, followup, correct: c });
    }
    if (!practice || preview) setFollow(followup ?? null);
    setCorrect(c);
    setStep("see");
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

  const stepIndex = step === "know" ? 0 : step === "see" ? 2 : 1;
  const hasVideo = !!day.video_url?.trim();

  // laptop stage follows the three steps: learn (chat bubble) → do (target) → see (coin)
  const stage =
    step === "know" ? (
      <Stage model="bubble" kicker={`Day ${day.day} · 1 idea`} title={day.title} note={day.tech ? `Tech word today: ${day.tech.term}` : undefined} extras={["chip"]} />
    ) : step === "see" ? (
      <Stage model="coin" kicker={`Day ${day.day} · done`} title={<>Another one on the <Accent>street.</Accent></>} note={day.target ? `Mission: ${day.target.title}` : undefined} extras={["target", "rocket"]} />
    ) : (
      <Stage model="target" kicker={`Day ${day.day} · your turn`} title="One quick task." note="No wrong way to try. Fizz has your back." extras={["bubble"]} />
    );

  return (
    <Screen stage={stage}>
      <TopBar right={<StepDots step={stepIndex} />} />
      {step !== "know" && (
        <Label className="shrink-0">
          Day {day.day} of {TOTAL_DAYS}
        </Label>
      )}

      {step === "know" && (
        <div className="rise-in flex min-h-0 flex-1 flex-col">
          {hasVideo ? (
            <>
              <Label className="shrink-0">
                Day {day.day} of {TOTAL_DAYS}
              </Label>
              <Headline size="md" className="mt-1 mb-3 shrink-0">
                {day.title}
              </Headline>
              <VideoPlayer url={day.video_url!} title={day.title} />
              <FizzSays className="mt-auto" width={72}>
                About a minute. Less than a chai cooling down.
              </FizzSays>
            </>
          ) : (
            <StoryPlayer key={day.day} day={day.day} title={day.title} cards={day.cards} tech={day.tech} onEnd={onStoryEnd} />
          )}
          {revisit ? (
            <div className="mt-3 flex shrink-0 gap-2">
              <Button variant="ghost" className="flex-1 !px-3" onClick={backToResult}>
                My result
              </Button>
              <Button className={`flex-1 !px-3 ${storyDone ? "cta-nudge" : ""}`} onClick={() => setStep("do")}>
                ↻ Try again
              </Button>
            </div>
          ) : hasVideo || storyDone ? (
            <Button className="cta-nudge mt-3 shrink-0" onClick={() => setStep("do")}>
              Start the task →
            </Button>
          ) : (
            <Button variant="ghost" className="mt-3 shrink-0" onClick={() => setStep("do")}>
              Skip to the task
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
            {step === "do" ? (preview ? `Admin preview, nothing is saved. ${DO_LINES[day.task.type]}` : practice ? `Practice round, nothing is saved. ${DO_LINES[day.task.type]}` : DO_LINES[day.task.type]) : "Last one. Tap what fits, no wrong answers."}
          </FizzSays>
          <div className="flex min-h-0 flex-1 flex-col">
            {step === "do" ? <TaskView task={day.task} onDone={onTaskDone} /> : <TaskView task={day.followup!} onDone={(f) => finish(answer, f)} />}
          </div>
        </div>
      )}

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
