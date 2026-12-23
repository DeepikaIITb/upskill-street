import course from "../../content/course.json";
import courseHi from "../../content/course.hi.json";
import { EXTRA } from "./topics";

export type Card = { heading: string; body: string; /** one big emoji shown on the story card */ emoji?: string };

/** "Under the hood": one real technical idea per day, in plain words, shown as the last story slide. */
export type Tech = { term: string; full: string; body: string; /** a tiny mono diagram, lines split by 
 */ example?: string };

/** The day's tiny real-world mission: three short steps, done in a couple of minutes. */
export type Target = { title: string; steps: string[]; done_when: string; minutes: number; /** a prompt to copy and paste into an AI app, shown with a Copy button */ copy?: string };

export type SortTask = {
  type: "sort";
  prompt: string;
  items: string[];
  /** label for each bucket, defaults to "Good for AI" / "Not for AI" */
  labels?: { good: string; bad: string };
};
export type SpotErrorTask = {
  type: "spot_error";
  prompt: string;
  question?: string;
  lines: string[];
};
export type PickPromptTask = {
  type: "pick_prompt";
  prompt: string;
  options: string[];
};
export type TryItTask = {
  type: "try_it";
  prompt: string;
  try_prompt: string;
  rate_label?: string;
};
export type PollTask = {
  type: "poll";
  prompt: string;
  options: string[];
};
export type ReflectTask = {
  type: "reflect";
  prompt: string;
  given?: string;
  placeholder?: string;
  example?: string;
};
export type QuizQuestion = { q: string; options: string[]; answer: number; why?: string };
export type QuizTask = {
  type: "quiz";
  prompt: string;
  questions: QuizQuestion[];
};

export type Task =
  | SortTask
  | SpotErrorTask
  | PickPromptTask
  | TryItTask
  | PollTask
  | ReflectTask
  | QuizTask;

export type TaskType = Task["type"];

/** A text piece of the worked example's prompt; n marks which of the three parts it shows (1, 2 or 3). */
export type Mark = { t: string; n?: number };

/**
 * The guided lesson format (goal, one worked example, build-it-yourself practice, feedback).
 * Used in place of the story and the task when a day has it. Placeholders {0} {1} {2} stand for
 * the learner's answer to each practice group or field, in order.
 */
export type Guided = {
  minutes: number;
  objective_label: string;
  objective: string;
  /** home: what's in the kitchen, shown as tiles; the last one is the question tile */
  tiles?: string[];
  /** work: the situation the lesson starts from */
  scene?: { label: string; text: string };
  example: {
    kicker: string;
    title: string;
    vague?: { label: string; prompt: string; reply: string; verdict: string };
    label?: string;
    ask: Mark[];
    reply: string[];
    parts: string[];
  };
  practice: {
    title: string;
    sub: string;
    /** home: tap chips; the first group may take several */
    groups?: { label: string; options: string[]; multi?: boolean }[];
    /** work: type short notes */
    fields?: { label: string; placeholder: string }[];
    template: string;
    /** how several picks are joined: [", ", " and "] */
    join?: string[];
    preview_label: string;
    tip?: string;
    cta: string;
  };
  feedback: {
    good: string;
    partial: string;
    reply_label: string;
    /** home: a reply per dish; the first whose items are all picked wins. lines use {1} {2} */
    replies?: { when: number[]; lines: string[] }[];
    reply_fallback?: string[];
    /** work: the draft built from the notes; {name} is the reader's name */
    draft?: string;
    checks_label: string;
    checks: string[];
    missing: string;
    tip?: { label: string; text: string };
    template?: { label: string; text: string };
    done: string;
  };
  ui: { start: string; next: string; close: string; listen: string; listen_again: string; copy: string; copied: string; voice?: string };
};

export type Day = {
  day: number;
  title: string;
  video_url?: string;
  /** an interactive explainer shown instead of the story (e.g. "prompt": a pretend chat where you send your first prompt) */
  demo?: "prompt";
  cards: Card[];
  tech?: Tech;
  task: Task;
  /** optional second, ungraded step (poll or reflect), e.g. Day 7 "what will you use next week?" */
  followup?: PollTask | ReflectTask;
  /**
   * sort: "good"/"bad" per item · spot_error / pick_prompt: index of the right option ·
   * quiz: answers live on each question · try_it / poll / reflect: null
   */
  answer: number | ("good" | "bad")[] | null;
  explanation: string;
  fizz_line: string;
  target?: Target;
  /** the newer guided lesson layout; when set it replaces the story and the task */
  guided?: Guided;
};

export type Course = {
  id: string;
  title: string;
  /** YYYY-MM-DD. Day 1 unlocks at 7:00 am IST on this date for everyone. */
  launch_date: string;
  /** length of the course; days without content yet simply stay closed */
  total_days?: number;
  days: Day[];
};

export const COURSE = course as Course;
export const TOTAL_DAYS = COURSE.total_days ?? COURSE.days.length;

/**
 * A day in the learner's language. Hindi text comes from content/course.hi.json, laid over the English:
 * strings are swapped, arrays line up by position (so answers, which are positions, never change),
 * and anything not translated stays English.
 */
export function getDay(n: number, lang: "en" | "hi" = "en"): Day | undefined {
  const extra = EXTRA.find((x) => x.en.day === n);
  const d = extra?.en ?? COURSE.days.find((x) => x.day === n);
  if (!d || lang !== "hi") return d;
  const hi = extra ? extra.hi : (courseHi.days as Record<string, unknown>)[String(n)];
  return hi ? (overlay(d, hi) as Day) : d;
}

function overlay(base: unknown, over: unknown): unknown {
  if (typeof over === "string") return typeof base === "string" || base === undefined ? over : base;
  if (Array.isArray(base)) return base.map((b, i) => (Array.isArray(over) && over[i] !== undefined ? overlay(b, over[i]) : b));
  if (base && typeof base === "object") {
    const out: Record<string, unknown> = { ...(base as Record<string, unknown>) };
    if (over && typeof over === "object")
      for (const [k, v] of Object.entries(over as Record<string, unknown>)) out[k] = overlay(out[k], v);
    return out;
  }
  if (base === undefined && over && typeof over === "object" && !Array.isArray(over)) return overlay({}, over);
  return base;
}

/** Graded task types have a right answer; the rest are opinion or practice. */
export function isGraded(t: TaskType) {
  return t === "sort" || t === "spot_error" || t === "pick_prompt" || t === "quiz";
}

/** Days 7 and 14 earn a shareable badge. */
export const BADGES = [
  { day: 7, title: "Week one, done.", titleHi: "पहला हफ़्ता पूरा.", accent: "done.", lead: "Week one,", label: "DAYS IN", line: "Seven days in. I'm basically your neighbour now." },
  { day: 14, title: "Street smart.", titleHi: "स्ट्रीट की स्मार्ट.", accent: "smart.", lead: "Street", label: "DAYS DONE", line: "14 days. You didn't just learn AI, you made it a habit." },
] as const;
