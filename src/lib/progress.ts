"use client";

import { getDay, TOTAL_DAYS } from "./course";
import { FEEDBACK_DAYS } from "./feedback";
import { computeStreak, learningIndex } from "./schedule";
import { topicOf, topicsFor, TOPICS, type TopicId, type Track } from "./topics";

/**
 * Everything lives in localStorage first, so the app works offline.
 * Answers are queued and pushed to Supabase whenever we're online.
 */

const KEY = "us:v1";
export const VISIT_GAP_MS = 30 * 60_000; // 30 min idle = a new visit

export type DayResult = {
  day: number;
  /** learning index (see schedule.ts) on which it was completed */
  on: number;
  at: string;
  correct: boolean | null;
  answer: unknown;
  followup?: unknown;
};

export type Profile = {
  deviceId: string;
  firstName: string;
  joinedAt: string;
};

type Store = {
  profile?: Profile;
  done: Record<number, DayResult>;
  queue: { kind: "join" | "respond" | "feedback"; body: unknown }[];
  visit: { started: number; last: number; completed: number[] };
  /** daily missions ticked off: day -> when (stays on this phone) */
  missions: Record<number, string>;
  /** feedback after days 1, 3, 7, 14: given (stars) or skipped, so it's asked only once */
  feedback: Record<number, { stars: number; comment?: string; at: string } | { skipped: true; at: string }>;
  /** the topic whose path is shown on the home screen */
  topic?: TopicId;
  /** which product they chose: "home" (Ghar ka AI) or "work" (AI at Work). Older stores have none: treat as home. */
  track?: Track;
};

const empty = (): Store => ({ done: {}, queue: [], visit: { started: 0, last: 0, completed: [] }, missions: {}, feedback: {} });

export function load(): Store {
  if (typeof window === "undefined") return empty();
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...empty(), ...JSON.parse(raw) } : empty();
  } catch {
    return empty();
  }
}

function save(s: Store) {
  localStorage.setItem(KEY, JSON.stringify(s));
  window.dispatchEvent(new Event("us:change"));
}

function randomId() {
  if (crypto?.randomUUID) return crypto.randomUUID();
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
}

export function createProfile(firstName: string, track?: Track): Profile {
  const s = load();
  if (track) {
    s.track = track;
    s.topic = topicsFor(track)[0].id;
  }
  const profile: Profile = {
    deviceId: s.profile?.deviceId ?? randomId(),
    firstName: firstName.trim(),
    joinedAt: new Date().toISOString(),
  };
  s.profile = profile;
  s.queue.push({ kind: "join", body: { device_id: profile.deviceId, first_name: profile.firstName } });
  save(s);
  void flushQueue();
  return profile;
}

/** Touch the visit clock. A visit = activity with no gap longer than 30 minutes. */
function touchVisit(s: Store, now = Date.now()) {
  if (now - s.visit.last > VISIT_GAP_MS) s.visit = { started: now, last: now, completed: [] };
  else s.visit.last = now;
}

export function recordResult(r: Omit<DayResult, "on" | "at">) {
  const s = load();
  touchVisit(s);
  const result: DayResult = { ...r, on: learningIndex(), at: new Date().toISOString() };
  s.done[r.day] = result;
  if (!s.visit.completed.includes(r.day)) s.visit.completed.push(r.day);
  if (s.profile) {
    s.queue.push({
      kind: "respond",
      body: {
        device_id: s.profile.deviceId,
        day: r.day,
        answer: r.answer,
        followup: r.followup ?? null,
        correct: r.correct,
      },
    });
  }
  save(s);
  void flushQueue();
}

/**
 * The checkpoint whose feedback is still owed (done, never answered or skipped), or null.
 * Without `day`: the most recent one, so someone on Day 6 is asked about Day 3, not Day 1.
 */
export function feedbackDue(s: Store = load(), day?: number): number | null {
  const days = day === undefined ? [...FEEDBACK_DAYS].reverse() : FEEDBACK_DAYS.filter((d) => d === day);
  return days.find((d) => s.done[d] && !s.feedback[d]) ?? null;
}

/** answering (or skipping) one checkpoint closes any older unanswered ones, so we never ask about stale days */
function closeOlder(s: Store, day: number, at: string) {
  for (const d of FEEDBACK_DAYS) if (d < day && s.done[d] && !s.feedback[d]) s.feedback[d] = { skipped: true, at };
}

export function saveFeedback(day: number, stars: number, comment: string, lang: "en" | "hi") {
  const s = load();
  const text = comment.trim().slice(0, 1000);
  const at = new Date().toISOString();
  s.feedback[day] = { stars, comment: text || undefined, at };
  closeOlder(s, day, at);
  if (s.profile) s.queue.push({ kind: "feedback", body: { device_id: s.profile.deviceId, after_day: day, stars, comment: text || null, lang } });
  save(s);
  void flushQueue();
}

export function skipFeedback(day: number) {
  const s = load();
  const at = new Date().toISOString();
  s.feedback[day] = { skipped: true, at };
  closeOlder(s, day, at);
  save(s);
}

/** Tick (or untick) a day's real-world mission. */
export function setMission(day: number, done: boolean) {
  const s = load();
  if (done) s.missions[day] = new Date().toISOString();
  else delete s.missions[day];
  save(s);
}

/** pick which topic's path the home screen shows */
export function setTopic(id: TopicId) {
  const s = load();
  s.topic = id;
  save(s);
}

/** the track this person is on (home for anyone who joined before tracks existed) */
export function trackOf(s: Store = load()): Track {
  return s.track ?? "home";
}

/** the topic shown on the home screen, kept inside the person's track */
export function currentTopic(s: Store = load()): TopicId {
  const topics = topicsFor(trackOf(s));
  return topics.find((t) => t.id === s.topic)?.id ?? topics[0].id;
}

/** switch between Ghar ka AI and AI at Work; progress on both is kept */
export function setTrack(track: Track) {
  const s = load();
  s.track = track;
  s.topic = topicsFor(track)[0].id;
  save(s);
}

/** the next lesson on a topic's path: the first one not done yet, or null when the topic is finished */
export function nextIn(id: TopicId, s: Store = load()): number | null {
  const topic = TOPICS.find((t) => t.id === id) ?? TOPICS[0];
  return topic.days.find((d) => !s.done[d] && getDay(d)) ?? null;
}

export type Status = {
  /** highest day open for everyone right now */
  unlocked: number;
  /** next day this person should do (lowest unfinished, <= unlocked), or null */
  next: number | null;
  /** true if `next` is an older day they missed */
  isCatchUp: boolean;
  /** visit limit reached: today's lesson + one catch-up already done this visit */
  restingThisVisit: boolean;
  doneToday: boolean;
  completedCount: number;
  streak: ReturnType<typeof computeStreak>;
};

/** Max lessons per visit: one for today, plus one extra catch-up day. */
export const MAX_PER_VISIT = 2;

export function getStatus(s: Store = load(), now = Date.now()): Status {
  // the next lesson on the chosen topic's path (it may only open tomorrow: see lessonState)
  const next = nextIn(currentTopic(s), s);
  const today = learningIndex(now);
  const results = Object.values(s.done);
  return {
    unlocked: TOTAL_DAYS,
    next,
    isCatchUp: false,
    restingThisVisit: false,
    doneToday: results.some((r) => r.on === today),
    // the AI course's own days (1 to 14), which drive badges, skills and the recap
    completedCount: results.filter((r) => r.day >= 1 && r.day <= TOTAL_DAYS).length,
    streak: computeStreak(results.map((r) => r.on), today),
  };
}

/**
 * One new lesson a day, per topic. A lesson opens when the one before it on its path is done,
 * and that one was finished on an earlier learning date (dates turn over at 7 am IST).
 * Finished lessons always stay open for review. The first lesson of each path is open from the start.
 */
export function lessonState(n: number, s: Store = load(), now = Date.now()): "done" | "open" | "tomorrow" | "later" {
  if (s.done[n]) return "done";
  const path = topicOf(n).days.filter((d) => getDay(d));
  const i = path.indexOf(n);
  if (i <= 0) return "open";
  const prev = s.done[path[i - 1]];
  if (!prev) return "later";
  return prev.on < learningIndex(now) ? "open" : "tomorrow";
}

/** Can this person open lesson n? Yes if it exists and is done or open today. */
export function canOpen(n: number, s: Store = load()): boolean {
  if (!getDay(n)) return false;
  if (PREVIEW_ONLY && getDay(n)?.guided) return true; // preview: the redesigned lessons open any time
  const st = lessonState(n, s);
  return st === "done" || st === "open";
}

/** when the next locked lesson opens: 7 am IST on the next learning date */
export function nextOpening(now = Date.now()): Date {
  return new Date((learningIndex(now) + 1) * 86_400_000 + 90 * 60_000);
}

let flushing = false;
const PREVIEW_ONLY = true as boolean;
export async function flushQueue() {
  if (PREVIEW_ONLY) return; // never send anything to the database from this preview build
  if (flushing || typeof navigator === "undefined" || !navigator.onLine) return;
  flushing = true;
  try {
    let s = load();
    while (s.queue.length) {
      const item = s.queue[0];
      const res = await fetch(`/api/${item.kind}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(item.body),
      }).catch(() => null);
      // offline or server trouble (incl. 503 = backend not set up yet): keep it, retry later.
      // a 4xx means the item itself is bad, so drop it rather than block the queue forever.
      if (!res || res.status >= 500) break;
      s = load();
      s.queue.shift();
      save(s);
    }
  } finally {
    flushing = false;
  }
}

export function resetAll() {
  localStorage.removeItem(KEY);
  window.dispatchEvent(new Event("us:change"));
}
