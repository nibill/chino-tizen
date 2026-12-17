// The day a manual mark as watched is given (change 16.C30): a plain
// year-month-day the remote steps with Up and Down, never later than today.
// Plain arithmetic on the three numbers, so it needs no more of the engine
// than the app already uses.

/** A calendar day. `m` is 1 to 12. */
export interface Day {
  y: number;
  m: number;
  d: number;
}

/** Which part of the day a key steps. */
export type DayPart = 'd' | 'm' | 'y';

/** The earliest year the control goes back to. */
export const FIRST_YEAR = 1950;

const pad = (n: number, width: number): string => {
  let s = String(n);
  while (s.length < width) s = `0${s}`;
  return s;
};

/** How many days month `m` of year `y` has. */
export function daysIn(y: number, m: number): number {
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

/** The day `now` is on the device's clock. */
export function todayOf(now: Date): Day {
  return { y: now.getFullYear(), m: now.getMonth() + 1, d: now.getDate() };
}

/** -1, 0 or 1: whether `a` is before, the same as, or after `b`. */
export function compareDays(a: Day, b: Day): number {
  if (a.y !== b.y) return a.y < b.y ? -1 : 1;
  if (a.m !== b.m) return a.m < b.m ? -1 : 1;
  if (a.d !== b.d) return a.d < b.d ? -1 : 1;
  return 0;
}

/** `YYYY-MM-DD`, as chino-api takes a day. */
export function isoDay(day: Day): string {
  return `${pad(day.y, 4)}-${pad(day.m, 2)}-${pad(day.d, 2)}`;
}

/**
 * [day] stepped by [by] (1 or -1) in [part]: a day crosses into the next or
 * the previous month, a month and a year keep the day as far as the month
 * has it. The result is never after [today] and never before `FIRST_YEAR`.
 */
export function stepDay(day: Day, part: DayPart, by: number, today: Day): Day {
  let { y, m, d } = day;
  if (part === 'd') {
    const t = new Date(Date.UTC(y, m - 1, d + by));
    y = t.getUTCFullYear();
    m = t.getUTCMonth() + 1;
    d = t.getUTCDate();
  } else if (part === 'm') {
    m += by;
    if (m < 1) {
      m = 12;
      y -= 1;
    } else if (m > 12) {
      m = 1;
      y += 1;
    }
    d = Math.min(d, daysIn(y, m));
  } else {
    y += by;
    d = Math.min(d, daysIn(y, m));
  }
  if (y < FIRST_YEAR) return day;
  const next = { y, m, d };
  return compareDays(next, today) > 0 ? today : next;
}

/** The IANA name of the device's time zone; `UTC` where the engine can't say. */
export function zoneName(): string {
  try {
    const zone = new Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (zone) return zone;
  } catch {
    /* an engine without it */
  }
  return 'UTC';
}
