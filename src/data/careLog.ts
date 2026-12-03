import { TODAY_DAY, TODAY_MONTH } from './today';
import { createStore } from './createStore';
import { currentHouseholdId, getAccount } from './session';
import { logEvent } from './timeline';
import { clockStore, useClock } from './clockStore';
import { householdOfPet, logDose, medsOf, petName, recordWeight, TODAY_ISO, unlogDose, weightsOf } from './petRecords';
import { ACCOUNTS } from './accounts';
import {
  Change, dayItems, Detail, Entry, fmtMin, findDuplicate, Item, Kind, patternsFor, pickSlot, Routine, routineProgress, DEFAULT_GRACE,
} from './careCore';
import { seedEntries, seedRoutines } from './careSeed';

export * from './careCore';

/**
 * The care log: the owner's routine settings, and one entry for everything that actually happened (who, when, what).
 * Entries are never overwritten: an edit adds to the entry's history and a delete is a soft delete that can be undone.
 * Every entry also lands on the household timeline. Demo data only; nothing here is medical advice.
 */
type LogState = { entries: Entry[]; routines: Record<string, Routine>; lessons: Record<string, true>; seq: number };
const initial = (): LogState => ({ entries: seedEntries(), routines: seedRoutines(), lessons: {}, seq: 1 });
export const careLogStore = createStore<LogState>(initial());
export const resetCareLog = () => careLogStore.set(initial());

export const actorName = () => getAccount()?.firstName ?? 'Owner';
export const nowMinutes = () => clockStore.get().minutes;
/** People who can log for a household (everyone with a customer account in it). */
export const householdMembers = (householdId = currentHouseholdId()): string[] => ACCOUNTS.filter((a) => a.app === 'customer' && a.householdId === householdId).map((a) => a.firstName);
export const canLogCare = () => !!getAccount()?.permissions.includes('care.log');

/** A lesson was finished today (by slug), so a trainer's homework node can be ticked. */
export const markLessonDone = (slug: string) => careLogStore.set((s) => ({ lessons: { ...s.lessons, [slug]: true } }));
export const lessonFinished = (slug: string) => !!careLogStore.get().lessons[slug];

/* ------------------------------------------------ routine ------------------------------------------------ */
export const routineOf = (petId: string, s = careLogStore.get()): Routine | undefined => s.routines[petId];
export const useRoutine = (petId: string) => routineOf(petId, careLogStore.use());
export type RoutineInput = Omit<Routine, 'setBy' | 'setAt' | 'history' | 'graceMin'> & { graceMin?: number };
/** Saves the owner's routine. The previous one is kept in the history with who changed it. */
export function setRoutine(petId: string, next: RoutineInput, by = actorName()): Routine {
  const prev = routineOf(petId);
  const at = nowMinutes();
  const history: Change[] = [...(prev?.history ?? []), { at, by, what: prev ? 'Changed the routine' : 'Set up the routine' }];
  const r: Routine = { ...next, graceMin: next.graceMin ?? prev?.graceMin ?? DEFAULT_GRACE, setBy: by, setAt: at, history };
  careLogStore.set((s) => ({ routines: { ...s.routines, [petId]: r } }));
  return r;
}

/* ------------------------------------------------ entries ------------------------------------------------ */
export const entriesOf = (petId: string, s = careLogStore.get()): Entry[] => s.entries.filter((e) => e.petId === petId);
export const useEntries = (petId: string): Entry[] => entriesOf(petId, careLogStore.use());
export const entryById = (id: string, s = careLogStore.get()): Entry | undefined => s.entries.find((e) => e.id === id);
export const useEntry = (id: string): Entry | undefined => entryById(id, careLogStore.use());

const SLOTTED: Kind[] = ['feed', 'water', 'walk', 'potty', 'litter'];
const TEXT: Record<Kind, (e: Entry) => string> = {
  feed: (e) => (e.status === 'skipped' ? 'Meal skipped' : `Meal logged, ate ${e.detail.eaten ?? 'some'}`),
  water: () => 'Water bowl refilled',
  walk: (e) => (e.status === 'skipped' ? 'Walk skipped' : `${e.detail.minutes ?? 0} min walk`),
  potty: (e) => `Potty: ${e.detail.potty ?? 'logged'}`,
  litter: (e) => `Litter check: ${e.detail.litter ?? 'logged'}`,
  treat: (e) => `${e.detail.count ?? 1} treat${(e.detail.count ?? 1) === 1 ? '' : 's'} given`,
  groom: (e) => `Grooming: ${(e.detail.did ?? []).join(', ') || 'done'}`,
  med: (e) => (e.status === 'skipped' ? 'Medicine missed' : 'Medicine given'),
  play: (e) => `${e.detail.minutes ?? 0} min of play`,
};
export const entryText = (e: Entry) => TEXT[e.kind](e);

export type NewEntry = { petId: string; kind: Kind; at?: number; by?: string; status?: 'done' | 'skipped'; reason?: string; detail?: Detail; day?: string; /** answer this routine slot instead of the nearest free one */ slot?: string; /** where it was logged from, e.g. "Notification" */ via?: string };
/** Logs one thing that happened. The time defaults to now and the person to whoever is signed in. */
export function addEntry(n: NewEntry): Entry {
  const day = n.day ?? TODAY_ISO;
  const at = n.at ?? nowMinutes();
  const by = n.by ?? actorName();
  const st = careLogStore.get();
  const slot = n.slot ?? (SLOTTED.includes(n.kind) ? pickSlot(routineOf(n.petId, st), n.kind, st.entries.filter((e) => e.petId === n.petId && e.day === day), at) : undefined);
  const e: Entry = { id: `e-${st.seq}`, petId: n.petId, kind: n.kind, day, slot, at, by, status: n.status ?? 'done', reason: n.reason, detail: n.detail ?? {}, via: n.via, history: [{ at: nowMinutes(), by, what: 'Logged' }] };
  careLogStore.set((s) => ({ entries: [...s.entries, e], seq: s.seq + 1 }));
  if (day === TODAY_ISO) {
    const household = householdOfPet(n.petId) ?? currentHouseholdId();
    logEvent({ household, petId: n.petId, actor: by, kind: e.kind === 'med' ? 'health' : 'care', text: `${petName(n.petId)}: ${entryText(e)}.` });
  }
  return e;
}

/** Another feeding in the same window as one already logged, so the screen can ask first. An explicit slot is checked on its own. */
export function duplicateOf(petId: string, kind: Kind, at: number, day = TODAY_ISO, slot?: string): Entry | undefined {
  const st = careLogStore.get();
  const today = st.entries.filter((e) => e.petId === petId && e.day === day);
  if (slot) return today.find((e) => !e.deleted && e.slot === slot && e.status === 'done');
  return findDuplicate(routineOf(petId, st), today, kind, at);
}

const describe = (before: Entry, patch: Partial<Pick<Entry, 'at' | 'reason' | 'status'>> & { detail?: Detail }): string[] => {
  const out: string[] = [];
  if (patch.at !== undefined && patch.at !== before.at) out.push(`Time ${fmtMin(before.at)} to ${fmtMin(patch.at)}`);
  if (patch.status && patch.status !== before.status) out.push(patch.status === 'skipped' ? 'Marked skipped' : 'Marked done');
  if (patch.reason !== undefined && patch.reason !== before.reason) out.push('Changed the reason');
  if (patch.detail) for (const k of Object.keys(patch.detail) as (keyof Detail)[]) if (JSON.stringify(patch.detail[k]) !== JSON.stringify(before.detail[k])) out.push(`Changed ${String(k)}`);
  return out;
};
/** Edits an entry. The old values stay in its history. */
export function editEntry(id: string, patch: Partial<Pick<Entry, 'at' | 'reason' | 'status'>> & { detail?: Detail }, by = actorName()): Entry | undefined {
  const before = entryById(id);
  if (!before || before.deleted) return undefined;
  const changes = describe(before, patch);
  if (!changes.length) return before;
  const next: Entry = { ...before, ...patch, detail: patch.detail ? { ...before.detail, ...patch.detail } : before.detail, history: [...before.history, ...changes.map((what) => ({ at: nowMinutes(), by, what }))] };
  careLogStore.set((s) => ({ entries: s.entries.map((e) => (e.id === id ? next : e)) }));
  if (next.kind === 'med' && next.detail.medId && next.day === TODAY_ISO) {
    if (next.status === 'done') logDose(next.detail.medId); else unlogDose(next.detail.medId);
  }
  return next;
}
/** Soft delete: the entry disappears from every count but keeps its history, and restoreEntry brings it back. */
export function deleteEntry(id: string, by = actorName()): Entry | undefined {
  const before = entryById(id);
  if (!before || before.deleted) return undefined;
  const next: Entry = { ...before, deleted: true, history: [...before.history, { at: nowMinutes(), by, what: 'Deleted' }] };
  careLogStore.set((s) => ({ entries: s.entries.map((e) => (e.id === id ? next : e)) }));
  if (next.kind === 'med' && next.status === 'done' && next.detail.medId && next.day === TODAY_ISO) unlogDose(next.detail.medId);
  return next;
}
export function restoreEntry(id: string, by = actorName()): Entry | undefined {
  const before = entryById(id);
  if (!before || !before.deleted) return undefined;
  const next: Entry = { ...before, deleted: false, history: [...before.history, { at: nowMinutes(), by, what: 'Restored' }] };
  careLogStore.set((s) => ({ entries: s.entries.map((e) => (e.id === id ? next : e)) }));
  if (next.kind === 'med' && next.status === 'done' && next.detail.medId && next.day === TODAY_ISO) logDose(next.detail.medId);
  return next;
}

/* ------------------------------------------------ medicine (from the vet's record only) ------------------------------------------------ */
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** Medicines due today from the vet's schedule: "Daily…", or a "next Sun, Nov 29" date that is today or earlier. */
export function medDueToday(schedule: string, today = { m: TODAY_MONTH, d: TODAY_DAY }): boolean {
  if (/^daily/i.test(schedule)) return true;
  const x = /next\s+\w+,\s+(\w{3})\s+(\d{1,2})/i.exec(schedule);
  if (!x) return false;
  const m = MONTHS.findIndex((n) => n.toLowerCase() === x[1].toLowerCase()) + 1;
  if (!m) return false;
  return m * 100 + Number(x[2]) <= today.m * 100 + today.d;
}
export const dueMeds = (petId: string) => medsOf(petId).filter((m) => medDueToday(m.schedule));
/** Medicines due today with no entry yet. */
export const dueMedsLeft = (petId: string) => dueMeds(petId).filter((m) => !medEntryToday(petId, m.id));
export const medEntryToday = (petId: string, medId: string): Entry | undefined =>
  careLogStore.get().entries.find((e) => !e.deleted && e.petId === petId && e.kind === 'med' && e.day === TODAY_ISO && e.detail.medId === medId);

/** The owner gives (or misses) a medicine that is on the vet's schedule. Returns the entry, or undefined when it is unknown or already logged today. */
export function logMedicine(medId: string, petId: string, o: { status?: 'done' | 'skipped'; at?: number; by?: string; reason?: string; via?: string } = {}): Entry | undefined {
  const m = medsOf(petId).find((x) => x.id === medId);
  if (!m || medEntryToday(petId, medId)) return undefined;
  const status = o.status ?? 'done';
  if (status === 'done') { logDose(medId); }
  return addEntry({ petId, kind: 'med', status, at: o.at, by: o.by, reason: status === 'skipped' ? o.reason ?? 'Missed' : undefined, detail: { medId }, via: o.via });
}

/** The owner weighs their pet at home. Stored with the vet's weight history, labeled with who entered it. */
export function logHomeWeight(petId: string, lbs: number, by = actorName()): boolean {
  if (!(lbs >= 1 && lbs <= 250)) return false;
  recordWeight(petId, Math.round(lbs * 10) / 10, by);
  return true;
}
/** Where a weight came from: the vet's record, or whoever entered it. */
export const weightSource = (by: string) => (by === 'vet-v03' ? 'From your vet' : `Logged by ${by}`);
export const weightPoints = (petId: string) => weightsOf(petId).map((w) => ({ on: w.on, lbs: w.lbs, source: weightSource(w.by) }));

/* ------------------------------------------------ today ------------------------------------------------ */
export function todayItems(petId: string, nowMin = nowMinutes(), s = careLogStore.get()): Item[] {
  return dayItems({ petId, day: TODAY_ISO, routine: routineOf(petId, s), entries: s.entries, dueMeds: dueMeds(petId).map((m) => ({ id: m.id, name: m.name })), nowMin });
}
/** Live items for Home: re-renders on any log, routine, record or clock change. */
export function useTodayItems(petId: string): Item[] {
  const s = careLogStore.use();
  const { minutes } = useClock();
  return todayItems(petId, minutes, s);
}
export const progressOf = (items: Item[]) => routineProgress(items);
export const patternsOf = (petId: string) => patternsFor(entriesOf(petId), petName(petId));
export const usePatterns = (petId: string) => patternsFor(entriesOf(petId, careLogStore.use()), petName(petId));
