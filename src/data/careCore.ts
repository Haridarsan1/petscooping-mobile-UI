import { formatMinutes } from './clockStore';

/**
 * Care core: pure rules for the owner's routine and the log of what actually happened. No stores, no screens.
 * Nothing here invents a value. A routine item exists only because the owner set it up (or the vet's record says so),
 * a status comes only from a log entry or from the owner's own time window, and nothing completes itself.
 */
export type Kind = 'feed' | 'water' | 'walk' | 'potty' | 'litter' | 'treat' | 'groom' | 'med' | 'play';
/** done = logged in the window · late = logged after the window, or the window passed with no log · skipped = the owner said so · not-logged = nothing yet */
export type Status = 'done' | 'late' | 'skipped' | 'not-logged';
export type Eaten = 'all' | 'some' | 'none';
export type PottyKind = 'outside' | 'inside' | 'accident';
export type GroomJob = 'brush' | 'nails' | 'bath' | 'teeth' | 'ears';
export type Detail = {
  eaten?: Eaten;
  drinking?: 'more' | 'less';
  minutes?: number;
  timer?: boolean;
  potty?: PottyKind;
  litter?: 'normal' | 'unusual';
  did?: GroomJob[];
  medId?: string;
  /** treats given (count) */
  count?: number;
};
export type Change = { at: number; by: string; what: string };
export type Entry = {
  id: string;
  petId: string;
  kind: Kind;
  /** ISO day, "2026-11-27" */
  day: string;
  /** the routine slot this entry answers, when there is one */
  slot?: string;
  /** minutes since midnight, when it happened */
  at: number;
  by: string;
  status: 'done' | 'skipped';
  reason?: string;
  detail: Detail;
  /** where it was logged from, when not the log screen */
  via?: string;
  deleted?: boolean;
  history: Change[];
};

export type FoodUnit = 'cups' | 'scoops' | 'cans' | 'pouches' | 'grams';
export const FOOD_UNITS: FoodUnit[] = ['cups', 'scoops', 'cans', 'pouches', 'grams'];
export type Routine = {
  feed?: { food: string; amount: number; unit: FoodUnit; times: string[] };
  water?: { times: string[] };
  walk?: { times: string[]; goalMin?: number };
  potty?: { times: string[] };
  litter?: { times: string[] };
  treats?: { limit?: number };
  groom?: { brush?: number; nails?: number; bath?: number };
  /** minutes after a scheduled time that still count as on time */
  graceMin: number;
  setBy: string;
  setAt: number;
  history: Change[];
};
export const DEFAULT_GRACE = 60;

export type SlotKind = 'feed' | 'water' | 'walk' | 'potty' | 'litter';
export type Slot = { id: string; kind: SlotKind; /** null = any time of day, so it can never be late */ minutes: number | null };

export const toMin = (hhmm: string): number => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
export const toHHMM = (min: number): string => `${String(Math.floor(min / 60) % 24).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
export const fmtMin = (min: number): string => formatMinutes(((min % 1440) + 1440) % 1440);
export const fmtTime = (hhmm: string): string => fmtMin(toMin(hhmm));

/** True when the owner has set anything up at all. */
export function hasRoutine(r: Routine | undefined): boolean {
  if (!r) return false;
  return slotsOf(r).length > 0 || !!(r.groom && (r.groom.brush || r.groom.nails || r.groom.bath));
}

/** Scheduled slots from the routine, earliest first. A walk with no times is one slot with no clock time. */
export function slotsOf(r: Routine | undefined): Slot[] {
  if (!r) return [];
  const out: Slot[] = [];
  const add = (kind: SlotKind, times: string[] | undefined) => {
    for (const t of [...(times ?? [])].sort()) out.push({ id: `${kind}@${t}`, kind, minutes: toMin(t) });
  };
  add('feed', r.feed?.times);
  add('water', r.water?.times);
  if (r.walk) { if (r.walk.times.length) add('walk', r.walk.times); else out.push({ id: 'walk@any', kind: 'walk', minutes: null }); }
  add('potty', r.potty?.times);
  add('litter', r.litter?.times);
  return out;
}

const live = (entries: Entry[]) => entries.filter((e) => !e.deleted);

/** The status of one slot on one day. `nowMin` is null for days that are over (an empty slot is then just not logged). */
export function slotStatus(slot: Slot, entries: Entry[], nowMin: number | null, grace: number): { status: Status; entry?: Entry } {
  const entry = live(entries).find((e) => e.slot === slot.id);
  if (entry) {
    if (entry.status === 'skipped') return { status: 'skipped', entry };
    if (slot.minutes !== null && entry.at > slot.minutes + grace) return { status: 'late', entry };
    return { status: 'done', entry };
  }
  if (slot.minutes !== null && nowMin !== null && nowMin > slot.minutes + grace) return { status: 'late' };
  return { status: 'not-logged' };
}

/** Which free slot a new entry answers: the nearest unfilled slot of that kind. Undefined when every slot is taken. */
export function pickSlot(routine: Routine | undefined, kind: Kind, entries: Entry[], at: number): string | undefined {
  const free = slotsOf(routine).filter((s) => s.kind === kind && !live(entries).some((e) => e.slot === s.id));
  if (!free.length) return undefined;
  const dist = (s: Slot) => (s.minutes === null ? Number.MAX_SAFE_INTEGER - 1 : Math.abs(s.minutes - at));
  return free.sort((a, b) => dist(a) - dist(b))[0].id;
}

/** A feeding already logged in the same window, so the app can ask before a second one. */
export function findDuplicate(routine: Routine | undefined, entries: Entry[], kind: Kind, at: number): Entry | undefined {
  const grace = routine?.graceMin ?? DEFAULT_GRACE;
  const same = live(entries).filter((e) => e.kind === kind && e.status === 'done');
  const near = slotsOf(routine).filter((s) => s.kind === kind && s.minutes !== null).sort((a, b) => Math.abs((a.minutes as number) - at) - Math.abs((b.minutes as number) - at))[0];
  return same.find((e) => (near && e.slot === near.id) || Math.abs(e.at - at) <= grace);
}

export type ItemKind = 'feed' | 'water' | 'walk' | 'potty' | 'litter' | 'groom' | 'med';
export type Item = {
  id: string;
  kind: ItemKind;
  /** clock time the owner set, when there is one */
  minutes: number | null;
  label: string;
  status: Status;
  entry?: Entry;
  /** where the value came from, for a vet-record item */
  vet?: boolean;
};
export type DueMed = { id: string; name: string };
const LABEL: Record<ItemKind, string> = { feed: 'Meal', water: 'Water', walk: 'Walk', potty: 'Potty', litter: 'Litter', groom: 'Brush', med: 'Medicine' };

/** Days between two ISO dates (b minus a). */
export const daysBetween = (a: string, b: string) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000);
export const addDays = (iso: string, n: number) => new Date(Date.parse(iso + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10);

/** Everything the owner set up (plus the vet's due medicines) for one day, each with an honest status. */
export function dayItems(i: { petId: string; day: string; routine: Routine | undefined; entries: Entry[]; dueMeds: DueMed[]; nowMin: number | null }): Item[] {
  const mine = live(i.entries).filter((e) => e.petId === i.petId);
  const today = mine.filter((e) => e.day === i.day);
  const grace = i.routine?.graceMin ?? DEFAULT_GRACE;
  const items: Item[] = [];
  for (const s of slotsOf(i.routine)) {
    const st = slotStatus(s, today, i.nowMin, grace);
    items.push({ id: s.id, kind: s.kind, minutes: s.minutes, label: LABEL[s.kind], status: st.status, entry: st.entry });
  }
  const g = i.routine?.groom;
  if (g) {
    for (const [job, every] of [['brush', g.brush], ['nails', g.nails], ['bath', g.bath]] as [GroomJob, number | undefined][]) {
      if (!every) continue;
      const jobs = mine.filter((e) => e.kind === 'groom' && e.status === 'done' && e.detail.did?.includes(job));
      const doneToday = jobs.find((e) => e.day === i.day);
      const last = jobs.filter((e) => e.day <= i.day).sort((a, b) => b.day.localeCompare(a.day))[0];
      const due = !last || daysBetween(last.day, i.day) >= every;
      if (doneToday) items.push({ id: `groom:${job}`, kind: 'groom', minutes: null, label: job === 'brush' ? 'Brush' : job === 'nails' ? 'Nails' : 'Bath', status: 'done', entry: doneToday });
      else if (due) items.push({ id: `groom:${job}`, kind: 'groom', minutes: null, label: job === 'brush' ? 'Brush' : job === 'nails' ? 'Nails' : 'Bath', status: 'not-logged' });
    }
  }
  for (const m of i.dueMeds) {
    const e = today.find((x) => x.kind === 'med' && x.detail.medId === m.id);
    items.push({ id: `med:${m.id}`, kind: 'med', minutes: null, label: m.name, status: !e ? 'not-logged' : e.status === 'skipped' ? 'skipped' : 'done', entry: e, vet: true });
  }
  return items;
}

/** "X of Y": only items the owner set up count. Logged late still counts as logged; skipped and not logged do not. */
export function routineProgress(items: Item[]): { done: number; total: number; late: number; skipped: number; complete: boolean } {
  const done = items.filter((x) => x.entry && x.entry.status === 'done').length;
  return {
    done,
    total: items.length,
    late: items.filter((x) => x.status === 'late').length,
    skipped: items.filter((x) => x.status === 'skipped').length,
    complete: items.length > 0 && done === items.length,
  };
}

/* ------------------------------------------------ sources ------------------------------------------------ */
export const VET_SOURCE = 'From your vet';
export const editedBy = (e: Entry) => (e.history.length > 1 ? e.history[e.history.length - 1].by : null);
/** "Logged by Alex · 7:42 AM", plus "edited by Maya" when someone changed it. */
export function entrySource(e: Entry): string {
  const ed = editedBy(e);
  const verb = e.status === 'skipped' ? 'Skipped by' : 'Logged by';
  return `${e.via ? `${verb} ${e.by} from ${e.via.toLowerCase()}` : `${verb} ${e.by}`} · ${fmtMin(e.at)}${ed ? ` · edited by ${ed}` : ''}`;
}
/** "Set by you" for the person who set it, else "Set by Maya". */
export const routineSource = (r: Routine | undefined, viewer: string): string => (r ? (r.setBy === viewer ? 'Set by you' : `Set by ${r.setBy}`) : 'Not set up');
export const STATUS_WORD: Record<Status, string> = { done: 'Done', late: 'Late', skipped: 'Skipped', 'not-logged': 'Not logged yet' };
/** The line to show when an item is tapped: its source, or an honest "not yet". */
export function itemSource(it: Item): string {
  if (it.entry) return `${entrySource(it.entry)}${it.entry.reason ? ` · ${it.entry.reason}` : ''}`;
  if (it.status === 'late') return `Late · not logged yet`;
  return 'Not logged yet';
}

/* ------------------------------------------------ patterns ------------------------------------------------ */
export type Pattern = { id: string; text: string };
const order = (a: Entry, b: Entry) => a.day.localeCompare(b.day) || a.at - b.at;
/**
 * Patterns in the owner's own logs. These only say what was logged and point to the care team. They never say why.
 */
export function patternsFor(entries: Entry[], petName: string): Pattern[] {
  const mine = live(entries).sort(order);
  const out: Pattern[] = [];
  const meals = mine.filter((e) => e.kind === 'feed' && e.status === 'done' && e.detail.eaten);
  const lastTwo = meals.slice(-2);
  if (lastTwo.length === 2 && lastTwo.every((e) => e.detail.eaten === 'none')) out.push({ id: 'two-none', text: `${petName} ate none of the last 2 meals you logged.` });
  const drinks = mine.filter((e) => e.kind === 'water' && e.detail.drinking);
  const days = [...new Set(drinks.map((e) => e.day))].sort();
  for (const dir of ['more', 'less'] as const) {
    const dd = days.filter((d) => drinks.some((e) => e.day === d && e.detail.drinking === dir));
    const last = dd[dd.length - 1];
    const prev = dd[dd.length - 2];
    if (last && prev && daysBetween(prev, last) === 1) out.push({ id: `drink-${dir}`, text: `${petName} was drinking ${dir} than usual 2 days in a row.` });
  }
  const lit = mine.filter((e) => e.kind === 'litter' && e.detail.litter).slice(-2);
  if (lit.length === 2 && lit.every((e) => e.detail.litter === 'unusual')) out.push({ id: 'litter', text: `The last 2 litter checks were unusual.` });
  return out;
}
export const PATTERN_ACTION = 'Message the care team';

/* ------------------------------------------------ history and sharing ------------------------------------------------ */
export function dayList(entries: Entry[], petId: string, today: string, days: number): { day: string; entries: Entry[] }[] {
  const mine = live(entries).filter((e) => e.petId === petId);
  const out: { day: string; entries: Entry[] }[] = [];
  for (let n = 0; n < days; n++) {
    const day = addDays(today, -n);
    const es = mine.filter((e) => e.day === day).sort((a, b) => a.at - b.at);
    if (es.length) out.push({ day, entries: es });
  }
  return out;
}

export type Series = { day: string; value: number }[];
/** One number per day for a chart. Days with no logs are 0, which is honest: nothing was logged. */
export function series(entries: Entry[], petId: string, today: string, days: number, pick: (e: Entry) => number): Series {
  const mine = live(entries).filter((e) => e.petId === petId);
  const out: Series = [];
  for (let n = days - 1; n >= 0; n--) {
    const day = addDays(today, -n);
    out.push({ day, value: mine.filter((e) => e.day === day).reduce((s, e) => s + pick(e), 0) });
  }
  return out;
}
export const mealsEaten = (e: Entry) => (e.kind === 'feed' && e.status === 'done' && e.detail.eaten && e.detail.eaten !== 'none' ? 1 : 0);
export const walkMinutes = (e: Entry) => (e.kind === 'walk' && e.status === 'done' ? e.detail.minutes ?? 0 : 0);
export const pottyOutside = (e: Entry) => (e.kind === 'potty' && e.detail.potty === 'outside' ? 1 : 0);
export const pottyAccidents = (e: Entry) => (e.kind === 'potty' && e.detail.potty !== 'outside' ? 1 : 0);

export type SummaryLine = { label: string; value: string; source: string };
export type VetSummary = { from: string; to: string; days: number; lines: SummaryLine[]; flags: string[]; loggedBy: string[] };
export type WeightPoint = { on: string; lbs: number; source: string };
/** The 14 or 30 day summary for the owner's vet: counts from the log, each with where it came from. */
export function vetSummary(i: { entries: Entry[]; petId: string; petName: string; today: string; days: 14 | 30; weights: WeightPoint[] }): VetSummary {
  const from = addDays(i.today, -(i.days - 1));
  const es = live(i.entries).filter((e) => e.petId === i.petId && e.day >= from && e.day <= i.today);
  const count = (f: (e: Entry) => boolean) => es.filter(f).length;
  const lines: SummaryLine[] = [];
  const src = (kind: Kind) => {
    const who = [...new Set(es.filter((e) => e.kind === kind).map((e) => e.by))];
    return who.length ? `Logged by ${who.join(' and ')}` : 'Not logged yet';
  };
  const meals = es.filter((e) => e.kind === 'feed');
  if (meals.length) {
    const eatenCount = (v: Eaten) => meals.filter((e) => e.status === 'done' && e.detail.eaten === v).length;
    lines.push({ label: 'Meals', value: `${meals.filter((e) => e.status === 'done').length} logged: ate all ${eatenCount('all')}, some ${eatenCount('some')}, none ${eatenCount('none')}${count((e) => e.kind === 'feed' && e.status === 'skipped') ? `, skipped ${count((e) => e.kind === 'feed' && e.status === 'skipped')}` : ''}`, source: src('feed') });
  }
  const drinks = es.filter((e) => e.kind === 'water');
  if (drinks.length) lines.push({ label: 'Water', value: `${drinks.length} refills, drinking more ${count((e) => e.detail.drinking === 'more')}, less ${count((e) => e.detail.drinking === 'less')}`, source: src('water') });
  const walks = es.filter((e) => e.kind === 'walk' && e.status === 'done');
  if (walks.length) lines.push({ label: 'Walks', value: `${walks.length} walk${walks.length === 1 ? '' : 's'}, ${walks.reduce((s, e) => s + (e.detail.minutes ?? 0), 0)} min`, source: src('walk') });
  const potty = es.filter((e) => e.kind === 'potty');
  if (potty.length) lines.push({ label: 'Potty', value: `outside ${count((e) => e.detail.potty === 'outside')}, inside ${count((e) => e.detail.potty === 'inside')}, accidents ${count((e) => e.detail.potty === 'accident')}`, source: src('potty') });
  const lit = es.filter((e) => e.kind === 'litter');
  if (lit.length) lines.push({ label: 'Litter checks', value: `normal ${count((e) => e.detail.litter === 'normal')}, unusual ${count((e) => e.detail.litter === 'unusual')}`, source: src('litter') });
  const meds = es.filter((e) => e.kind === 'med');
  if (meds.length) lines.push({ label: 'Medicine', value: `given ${meds.filter((e) => e.status === 'done').length}, missed ${meds.filter((e) => e.status === 'skipped').length}`, source: src('med') });
  const slotted = es.filter((e) => e.slot);
  const lateOnes = slotted.filter((e) => e.status === 'done' && /@\d\d:\d\d$/.test(e.slot ?? '') && e.at > toMin((e.slot as string).split('@')[1]) + DEFAULT_GRACE);
  if (lateOnes.length) lines.push({ label: 'Logged late', value: `${lateOnes.length}`, source: 'From the owner’s time window' });
  for (const w of i.weights.filter((x) => x.on >= from && x.on <= i.today)) lines.push({ label: 'Weight', value: `${w.lbs} lbs on ${w.on}`, source: w.source });
  const flags = patternsFor(i.entries.filter((e) => e.petId === i.petId), i.petName).map((p) => p.text);
  return { from, to: i.today, days: i.days, lines, flags, loggedBy: [...new Set(es.map((e) => e.by))] };
}
