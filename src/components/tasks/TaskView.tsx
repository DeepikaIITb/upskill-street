"use client";

import type { Task } from "@/lib/course";
import { PickPrompt, Poll } from "./PickPrompt";
import { Quiz } from "./Quiz";
import { Reflect } from "./Reflect";
import { Sort } from "./Sort";
import { SpotError } from "./SpotError";
import { TryIt } from "./TryIt";

/** Picks the right component for each task type. */
export function TaskView({ task, onDone }: { task: Task; onDone: (answer: unknown) => void }) {
  switch (task.type) {
    case "sort":
      return <Sort task={task} onDone={onDone} />;
    case "spot_error":
      return <SpotError task={task} onDone={onDone} />;
    case "pick_prompt":
      return <PickPrompt task={task} onDone={onDone} />;
    case "poll":
      return <Poll task={task} onDone={onDone} />;
    case "reflect":
      return <Reflect task={task} onDone={onDone} />;
    case "try_it":
      return <TryIt task={task} onDone={onDone} />;
    case "quiz":
      return <Quiz task={task} onDone={onDone} />;
  }
}
