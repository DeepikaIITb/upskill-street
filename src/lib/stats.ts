import type { Day } from "./course";

/** Counts shown on the See screen. Built only from real rows in Supabase. */
export type DayStats = {
  configured: boolean;
  total: number;
  /**
   * sort: per item [good, bad] · spot_error / pick_prompt / poll: per option ·
   * quiz: per question, per option · try_it: ratings 1..5 (index 0 = 1 star) · reflect: []
   */
  counts: number[] | number[][];
  followup?: number[];
  correct?: number;
};

type Row = { answer: unknown; followup: unknown; correct: boolean | null };

export function aggregate(day: Day, rows: Row[]): DayStats {
  const t = day.task;
  const total = rows.length;
  let counts: number[] | number[][] = [];

  switch (t.type) {
    case "sort": {
      const c = t.items.map(() => [0, 0]);
      for (const r of rows) {
        if (!Array.isArray(r.answer)) continue;
        r.answer.forEach((v, i) => {
          if (c[i] && (v === "good" || v === "bad")) c[i][v === "good" ? 0 : 1]++;
        });
      }
      counts = c;
      break;
    }
    case "spot_error":
    case "pick_prompt":
    case "poll": {
      const n = t.type === "spot_error" ? t.lines.length : t.options.length;
      const c = new Array(n).fill(0);
      for (const r of rows) if (typeof r.answer === "number" && c[r.answer] !== undefined) c[r.answer]++;
      counts = c;
      break;
    }
    case "quiz": {
      const c = t.questions.map((q) => new Array(q.options.length).fill(0));
      for (const r of rows) {
        if (!Array.isArray(r.answer)) continue;
        r.answer.forEach((v, i) => {
          if (typeof v === "number" && c[i]?.[v] !== undefined) c[i][v]++;
        });
      }
      counts = c;
      break;
    }
    case "try_it": {
      const c = [0, 0, 0, 0, 0];
      for (const r of rows) if (typeof r.answer === "number" && r.answer >= 1 && r.answer <= 5) c[r.answer - 1]++;
      counts = c;
      break;
    }
    case "reflect":
      counts = [];
      break;
  }

  let followup: number[] | undefined;
  if (day.followup?.type === "poll") {
    followup = new Array(day.followup.options.length).fill(0);
    for (const r of rows) if (typeof r.followup === "number" && followup[r.followup] !== undefined) followup[r.followup]++;
  }

  const correct = rows.filter((r) => r.correct === true).length;
  return { configured: true, total, counts, followup, correct };
}

/** Checks that an answer has the right shape for the day's task (server-side guard). */
export function validAnswer(day: Day, answer: unknown): boolean {
  const t = day.task;
  switch (t.type) {
    case "sort":
      return Array.isArray(answer) && answer.length === t.items.length && answer.every((v) => v === "good" || v === "bad");
    case "spot_error":
      return Number.isInteger(answer) && (answer as number) >= 0 && (answer as number) < t.lines.length;
    case "pick_prompt":
    case "poll":
      return Number.isInteger(answer) && (answer as number) >= 0 && (answer as number) < t.options.length;
    case "quiz":
      return Array.isArray(answer) && answer.length === t.questions.length && answer.every((v, i) => Number.isInteger(v) && v >= 0 && v < t.questions[i].options.length);
    case "try_it":
      return Number.isInteger(answer) && (answer as number) >= 1 && (answer as number) <= 5;
    case "reflect":
      return typeof answer === "string" && answer.length <= 500;
  }
}

/** Is this answer right? null for ungraded tasks. */
export function grade(day: Day, answer: unknown): boolean | null {
  const t = day.task;
  if (t.type === "quiz") {
    return Array.isArray(answer) && t.questions.every((q, i) => answer[i] === q.answer);
  }
  if (day.answer === null || day.answer === undefined) return null;
  if (Array.isArray(day.answer)) {
    return Array.isArray(answer) && day.answer.every((v, i) => answer[i] === v);
  }
  return answer === day.answer;
}

/**
 * How many parts of a graded task were right: sort items, quiz questions, or the one pick.
 * The single source for every "x/y correct" in the app, so the result screen and My street always agree.
 * null for ungraded tasks (try it, poll, reflect).
 */
export function pointsOf(day: Day, answer: unknown): { right: number; total: number } | null {
  const t = day.task;
  if (t.type === "sort") {
    const key = day.answer as ("good" | "bad")[];
    const mine = Array.isArray(answer) ? answer : [];
    return { right: t.items.filter((_, i) => mine[i] === key[i]).length, total: t.items.length };
  }
  if (t.type === "quiz") {
    const mine = Array.isArray(answer) ? answer : [];
    return { right: t.questions.filter((q, i) => mine[i] === q.answer).length, total: t.questions.length };
  }
  if (t.type === "spot_error" || t.type === "pick_prompt") return { right: answer === day.answer ? 1 : 0, total: 1 };
  return null;
}
