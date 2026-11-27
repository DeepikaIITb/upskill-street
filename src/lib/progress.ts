"use client";

import { COURSE, getDay, TOTAL_DAYS } from "./course";
import { computeStreak, learningIndex, unlockedDay } from "./schedule";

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
  flat?: string;
  joinedAt: string;
};

type Store = {
  profile?: Profile;
  done: Record<number, DayResult>;
  queue: { kind: "join" | "respond"; body: unknown }[];
  visit: { started: number; last: number; completed: number[] };
  /** daily missions ticked off: day -> when (stays on this phone) */
  missions: Record<number, string>;
};

const empty = (): Store => ({ done: {}, queue: [], visit: { started: 0, last: 0, completed: [] }, missions: {} });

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

export function createProfile(firstName: string, flat?: string): Profile {
  const s = load();
  const profile: Profile = {
    deviceId: s.profile?.deviceId ?? randomId(),
    firstName: firstName.trim(),
    flat: flat?.trim() || undefined,
    joinedAt: new Date().toISOString(),
  };
  s.profile = profile;
  s.queue.push({ kind: "join", body: { device_id: profile.deviceId, first_name: profile.firstName, flat: profile.flat ?? null } });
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

/** Tick (or untick) a day's real-world mission. */
export function setMission(day: number, done: boolean) {
  const s = load();
  if (done) s.missions[day] = new Date().toISOString();
  else delete s.missions[day];
  save(s);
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
  const unlocked = unlockedDay(COURSE.launch_date, TOTAL_DAYS, now);
  let next: number | null = null;
  for (let d = 1; d <= unlocked; d++) {
    if (!s.done[d] && getDay(d)) {
      next = d;
      break;
    }
  }
  const today = learningIndex(now);
  const visitActive = now - s.visit.last <= VISIT_GAP_MS;
  const doneThisVisit = visitActive ? s.visit.completed.length : 0;
  const results = Object.values(s.done);
  return {
    unlocked,
    next,
    isCatchUp: next !== null && next < unlocked,
    restingThisVisit: next !== null && doneThisVisit >= MAX_PER_VISIT,
    doneToday: results.some((r) => r.on === today),
    completedCount: results.length,
    streak: computeStreak(results.map((r) => r.on), today),
  };
}

/** Can this person open day n right now? (no skipping ahead) */
export function canOpen(n: number, s: Store = load()): boolean {
  if (s.done[n]) return true; // revisit finished days any time
  const st = getStatus(s);
  return st.next === n && !st.restingThisVisit;
}

let flushing = false;
export async function flushQueue() {
  if (flushing || typeof navigator === "undefined" || !navigator.onLine) return;
  flushing = true;
  try {
    let s = load();
    while (s.queue.length) {
      const item = s.queue[0];
      const res = await fetch(item.kind === "join" ? "/api/join" : "/api/respond", {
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
