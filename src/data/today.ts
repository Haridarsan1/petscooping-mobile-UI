/**
 * The demo's calendar. The day is the REAL current date (so "Today" visits, logs and calendars always match the
 * device); only the time of day is demo time (see clockStore). Demo data was authored around Friday, Nov 27, 2026
 * (the ANCHOR). Every authored date goes through `shiftIso`, `shiftText` or `shiftV`, which move it by the same
 * number of days, so the whole world stays consistent: a visit authored "today" is today, "next Monday" stays
 * the same distance away. Pure and dependency-free so any store or test can import it.
 */
export const ANCHOR_ISO = '2026-11-27';
const DAY = 86400000;

const pad = (n: number) => String(n).padStart(2, '0');
const isoOf = (d: Date) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
const utc = (iso: string) => Date.parse(`${iso}T00:00:00Z`);

/** Local calendar date of the device as an ISO day. */
export function localIso(now: Date = new Date()): string {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export const TODAY_ISO = localIso();
/** Days between the authored anchor and the real today. */
export const SHIFT_DAYS = Math.round((utc(TODAY_ISO) - utc(ANCHOR_ISO)) / DAY);

export const addIsoDays = (iso: string, n: number): string => isoOf(new Date(utc(iso) + n * DAY));
export const daysBetweenIso = (a: string, b: string): number => Math.round((utc(b) - utc(a)) / DAY);
/** An authored ISO day moved onto the real calendar. */
export const shiftIso = (iso: string): string => addIsoDays(iso, SHIFT_DAYS);

export const TODAY_YEAR = Number(TODAY_ISO.slice(0, 4));
export const TODAY_MONTH = Number(TODAY_ISO.slice(5, 7));
export const TODAY_DAY = Number(TODAY_ISO.slice(8, 10));

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DOW_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DOW_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const monthName = (m: number) => MONTHS[m - 1];
export const dowOfIso = (iso: string, long = false) => (long ? DOW_LONG : DOW_SHORT)[new Date(utc(iso)).getUTCDay()];

/** "Thu, Dec 3" for any ISO day. */
export const labelOfIso = (iso: string, long = false) => `${dowOfIso(iso, long)}, ${MONTHS[Number(iso.slice(5, 7)) - 1]} ${Number(iso.slice(8, 10))}`;

/** The year an authored month/day belongs to, nearest to the anchor. */
const authoredYear = (m: number) => (m <= 1 ? 2027 : 2026);

const RE = new RegExp(`(?:\\b(${[...DOW_LONG, ...DOW_SHORT].join('|')}),? )?\\b(${MONTHS.join('|')}) (\\d{1,2})\\b(?!\\d)`, 'g');

/**
 * Moves every date written in a sentence ("Fri, Nov 27", "Nov 2", "Sat, Dec 12", "Friday, Nov 27") by the shift,
 * and recomputes a weekday that comes with it. Month names without a day ("born Feb 2026") are left alone.
 */
export function shiftText(text: string): string {
  if (SHIFT_DAYS === 0) return text;
  return text.replace(RE, (_m, dow: string | undefined, mon: string, day: string) => {
    const m = MONTHS.indexOf(mon) + 1;
    const authored = `${authoredYear(m)}-${pad(m)}-${pad(Number(day))}`;
    const iso = shiftIso(authored);
    const d = Number(iso.slice(8, 10));
    const month = MONTHS[Number(iso.slice(5, 7)) - 1];
    if (!dow) return `${month} ${d}`;
    const long = dow.length > 3;
    return `${dowOfIso(iso, long)}, ${month} ${d}`;
  });
}

/** Shifts every string in a JSON-like structure, plus `{ day, month }` number pairs. Returns a new value. */
export function deepShift<T>(value: T): T {
  if (typeof value === 'string') return (/^\d{4}-\d{2}-\d{2}$/.test(value) ? shiftIso(value) : shiftText(value)) as unknown as T;
  if (Array.isArray(value)) return value.map(deepShift) as unknown as T;
  if (value && typeof value === 'object') {
    const o = value as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(o)) out[k] = deepShift(o[k]);
    if (typeof o.day === 'number' && typeof o.month === 'number') {
      const iso = shiftIso(`${authoredYear(o.month)}-${pad(o.month)}-${pad(o.day)}`);
      out.day = Number(iso.slice(8, 10));
      out.month = Number(iso.slice(5, 7));
    }
    return out as T;
  }
  return value;
}

export type VD = { m: number; d: number };
/** A month/day written for the anchor world, moved onto the real calendar. */
export function shiftV(v: VD): VD {
  const iso = shiftIso(`${authoredYear(v.m)}-${pad(v.m)}-${pad(v.d)}`);
  return { m: Number(iso.slice(5, 7)), d: Number(iso.slice(8, 10)) };
}
/** The year a shifted month/day belongs to (the calendar window is about +-6 months around today). */
export const yearOfV = (v: VD): number => (v.m < TODAY_MONTH - 6 ? TODAY_YEAR + 1 : v.m > TODAY_MONTH + 6 ? TODAY_YEAR - 1 : TODAY_YEAR);
export const isoOfV = (v: VD): string => `${yearOfV(v)}-${pad(v.m)}-${pad(v.d)}`;
/** Days from today to a month/day (negative = past). */
export const daysFromToday = (v: VD): number => daysBetweenIso(TODAY_ISO, isoOfV(v));

/** The whole demo week from today. */
export const weekFromToday = (n = 7): VD[] => Array.from({ length: n }, (_, i) => {
  const iso = addIsoDays(TODAY_ISO, i);
  return { m: Number(iso.slice(5, 7)), d: Number(iso.slice(8, 10)) };
});

/** "Dec 3", "Thu, Dec 3" and "Thursday, Dec 3" for the real today. */
export const TODAY_SHORT = `${MONTHS[TODAY_MONTH - 1]} ${TODAY_DAY}`;
export const TODAY_LABEL = labelOfIso(TODAY_ISO);
export const TODAY_LONG = labelOfIso(TODAY_ISO, true);
/** "Dec 3 – Dec 9": today and the six days after it. */
export const WEEK_RANGE = `${TODAY_SHORT} – ${labelOfIso(addIsoDays(TODAY_ISO, 6)).slice(5)}`;

/** `{ day, month }` for an authored month/day, moved onto the real calendar. */
export const dm = (m: number, d: number): { day: number; month: number } => { const v = shiftV({ m, d }); return { day: v.d, month: v.m }; };
