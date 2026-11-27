/**
 * Daily unlock rules.
 *
 * A "learning date" runs from 7:00 am IST to 6:59 am IST the next morning.
 * IST is UTC+5:30 with no daylight saving, so 7:00 am IST is always 01:30 UTC.
 * Day N unlocks at 7:00 am IST on (launch_date + N - 1), the same moment for everyone.
 */

const DAY_MS = 86_400_000;
const UNLOCK_OFFSET_MS = (1 * 60 + 30) * 60_000; // 01:30 UTC = 07:00 IST

/** Integer count of learning dates since 1970, used for date maths. */
export function learningIndex(at: Date | number = Date.now()): number {
  const t = typeof at === "number" ? at : at.getTime();
  return Math.floor((t - UNLOCK_OFFSET_MS) / DAY_MS);
}

/** "YYYY-MM-DD" → learning index for that calendar date. */
export function dateToIndex(ymd: string): number {
  const [y, m, d] = ymd.split("-").map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / DAY_MS);
}

export function indexToDate(i: number): string {
  return new Date(i * DAY_MS).toISOString().slice(0, 10);
}

/** Highest course day that is open right now (0 = course hasn't started). */
export function unlockedDay(launchDate: string, totalDays: number, now = Date.now()): number {
  const n = learningIndex(now) - dateToIndex(launchDate) + 1;
  return Math.max(0, Math.min(totalDays, n));
}

/** When does a given day open? Returned as a real Date. */
export function unlockTime(launchDate: string, day: number): Date {
  return new Date((dateToIndex(launchDate) + day - 1) * DAY_MS + UNLOCK_OFFSET_MS);
}

/** Friendly IST label, e.g. "Mon 1 Dec, 7 am". */
export function istLabel(d: Date): string {
  const fmt = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    weekday: "short",
    day: "numeric",
    month: "short",
  });
  return `${fmt.format(d)}, 7 am`;
}

/**
 * Streak: learning dates in a row on which you finished at least one lesson.
 * Grace: a single missed date doesn't break it. Two missed in a row does.
 * Missed dates don't add to the count; they're just forgiven.
 */
export function computeStreak(doneIdx: number[], today = learningIndex()): { count: number; alive: boolean; graceUsedToday: boolean } {
  const done = new Set(doneIdx);
  if (done.size === 0) return { count: 0, alive: false, graceUsedToday: false };

  // Where does the chain start? Today if done, else the latest done date within grace.
  let cursor = today;
  let misses = 0;
  while (!done.has(cursor)) {
    misses++;
    cursor--;
    if (misses > 2) return { count: 0, alive: false, graceUsedToday: false };
  }
  // today not done counts as "still time", so allow: today pending + 1 missed date.
  const graceUsedToday = misses === 2;

  let count = 0;
  let gap = 0;
  for (let i = cursor; i >= cursor - 400; i--) {
    if (done.has(i)) {
      count++;
      gap = 0;
    } else {
      gap++;
      if (gap > 1) break;
    }
  }
  return { count, alive: true, graceUsedToday };
}
