import type { HouseholdId } from './accounts';
import { createStore } from './createStore';
import { DIRECTORY, HouseholdKey, directoryFor } from './households';
import { pushNotif } from './notifFeed';
import { STAFF, StaffId, canPerform, staffLabel } from './staff';
import { logEvent } from './timeline';
import type { UpcomingVisit } from './types';
import { SERVICES } from './servicesContent';
import { TODAY_ISO, TODAY_MONTH, TODAY_YEAR, addIsoDays, daysBetweenIso, dowOfIso, isoOfV, monthName, shiftV, weekFromToday, yearOfV } from './today';
import type { BookableServiceId } from '../pricing/services';

/**
 * The schedule: ONE list of visits for every role. The admin calendar, each Care Pro's route, trainer and
 * vet days, the dispatch board and the customer's visit list all read it, so a reassignment changes all of
 * them at once. Demo data. "Today" is the real current date; the seed is authored around Fri, Nov 27 and shifted onto it (today.ts).
 */
export type VisitStatus = 'scheduled' | 'soon' | 'onway' | 'arrived' | 'done';
export type VDate = { m: number; d: number };
export type OpsVisit = {
  id: string;
  date: VDate;
  /** display time, 12-hour without am/pm like the route ("9:00", "1:30") */
  time: string;
  /** shown to customers, e.g. "morning" or "9–11 AM" */
  window: string;
  service: BookableServiceId;
  household: HouseholdKey;
  petId?: string;
  who: string;
  proId: StaffId;
  status: VisitStatus;
  /** the customer-facing visit screen id (/visits/<id>) */
  customerVisitId?: string;
  /** id in the customer's upcoming list (manage plan) */
  upcomingId?: string;
  flag?: 'issue';
  /** short note shown with the visit (e.g. moved for storm) */
  note?: string;
  /** set when the customer booked it in the app: how it is paid for. Payment is always pending (no backend). */
  booking?: { uses: 'included' | 'addon' | 'program'; price: number; payment: 'pending'; programId?: string; sessionNo?: number };
};

export const TODAY: VDate = { m: TODAY_MONTH, d: Number(TODAY_ISO.slice(8, 10)) };
/** Today and the six days after it. */
export const WEEK_DATES: VDate[] = weekFromToday(7);
export const dowOf = (v: VDate) => dowOfIso(isoOfV(v));
export const dateLabel = (v: VDate) => `${dowOf(v)}, ${monthName(v.m)} ${v.d}`;
export const sameDate = (a: VDate, b: VDate) => a.m === b.m && a.d === b.d;
const ord = (v: VDate) => daysBetweenIso(TODAY_ISO, isoOfV(v));
export const isToday = (v: VDate) => sameDate(v, TODAY);
export const isPast = (v: VDate) => ord(v) < 0;
export const minutesOf = (time: string) => {
  const [h, m] = time.split(':').map(Number);
  return (h < 7 ? h + 12 : h) * 60 + m;
};

const V = (o: Omit<OpsVisit, 'status' | 'window'> & Partial<Pick<OpsVisit, 'status' | 'window'>>): OpsVisit => ({ status: 'scheduled', window: o.time, ...o });
const D = (m: number, d: number): VDate => shiftV({ m, d });

export function seedVisits(): OpsVisit[] {
  return [
    // ---- earlier this week (done)
    V({ id: 'e1', date: D(11, 23), time: '9:00', service: 'yard', household: 'okafor', who: 'Okafor household · 3 dogs', proId: 'pro-a07', status: 'done' }),
    V({ id: 'e2', date: D(11, 24), time: '10:30', service: 'yard', household: 'nguyen', petId: 'scout', who: 'Scout · Nguyen household', proId: 'pro-a07', status: 'done' }),
    V({ id: 'e3', date: D(11, 25), time: '2:00', service: 'litter', household: 'chen', who: 'Chen household · 2 cats', proId: 'pro-a07', status: 'done' }),
    V({ id: 'e4', date: D(11, 26), time: '11:00', service: 'groom', household: 'patel', petId: 'rosie', who: 'Rosie · Patel household', proId: 'groomer-g02', status: 'done' }),
    // ---- today (Fri, Nov 27)
    V({ id: 's1', date: D(11, 27), time: '9:00', service: 'yard', household: 'nguyen', petId: 'scout', who: 'Scout · Nguyen household', proId: 'pro-a07', flag: 'issue' }),
    V({ id: 'lp1', date: D(11, 27), time: '9:30', service: 'litter', household: 'lopez', who: 'Lopez household · 2 cats', proId: 'pro-b02' }),
    V({ id: 's2', date: D(11, 27), time: '10:30', service: 'yard', household: 'rivera', petId: 'bella', who: 'Bella · Rivera household', proId: 'pro-a07', customerVisitId: 'v_001' }),
    V({ id: 'ts1', date: D(11, 27), time: '10:45', service: 'train', household: 'brooks', petId: 'luna', who: 'Luna · Brooks household', proId: 'trainer-t01' }),
    V({ id: 'vv1', date: D(11, 27), time: '11:30', service: 'vet', household: 'rivera', petId: 'bella', who: 'Bella · Rivera household', proId: 'vet-v03' }),
    V({ id: 's3', date: D(11, 27), time: '11:45', service: 'groom', household: 'patel', petId: 'rosie', who: 'Rosie · Patel household', proId: 'groomer-g02' }),
    V({ id: 'vv2', date: D(11, 27), time: '1:00', service: 'vet', household: 'kim', petId: 'mochi', who: 'Mochi · Kim household', proId: 'vet-v03' }),
    V({ id: 's4', date: D(11, 27), time: '1:30', service: 'yard', household: 'okafor', who: 'Okafor household · 3 dogs', proId: 'pro-a07' }),
    V({ id: 'ts2', date: D(11, 27), time: '2:00', service: 'train', household: 'rivera', petId: 'bella', who: 'Bella · Rivera household', proId: 'trainer-t01' }),
    V({ id: 's5', date: D(11, 27), time: '3:00', service: 'litter', household: 'chen', who: 'Chen household · 2 cats', proId: 'pro-a07' }),
    V({ id: 'vv3', date: D(11, 27), time: '3:30', service: 'vet', household: 'lee', petId: 'pepper', who: 'Pepper · Lee household', proId: 'vet-v03' }),
    V({ id: 'ts3', date: D(11, 27), time: '4:15', service: 'train', household: 'nguyen', petId: 'scout', who: 'Scout · Nguyen household', proId: 'trainer-t01' }),
    // ---- the week ahead
    V({ id: 'f1', date: D(11, 28), time: '9:00', service: 'yard', household: 'okafor', who: 'Okafor household · 3 dogs', proId: 'pro-c11' }),
    V({ id: 'f2', date: D(11, 28), time: '10:30', service: 'litter', household: 'chen', who: 'Chen household · 2 cats', proId: 'pro-b02' }),
    V({ id: 'u1', date: D(11, 30), time: '9:00', window: 'morning', service: 'yard', household: 'rivera', petId: 'bella', who: 'Bella · Rivera household', proId: 'pro-a07', upcomingId: 'v1' }),
    V({ id: 'l1', date: D(11, 30), time: '10:30', window: 'morning', service: 'yard', household: 'lee', petId: 'pepper', who: 'Pepper · Lee household', proId: 'pro-a07', upcomingId: 'l1' }),
    V({ id: 'f3', date: D(11, 30), time: '1:00', service: 'groom', household: 'patel', petId: 'rosie', who: 'Rosie · Patel household', proId: 'groomer-g02' }),
    V({ id: 'f4', date: D(12, 1), time: '9:00', service: 'yard', household: 'nguyen', petId: 'scout', who: 'Scout · Nguyen household', proId: 'pro-c11' }),
    V({ id: 'f5', date: D(12, 1), time: '11:00', service: 'litter', household: 'lopez', who: 'Lopez household · 2 cats', proId: 'pro-b02' }),
    V({ id: 'f6', date: D(12, 2), time: '9:30', service: 'yard', household: 'brooks', petId: 'luna', who: 'Luna · Brooks household', proId: 'pro-a07' }),
    V({ id: 'f7', date: D(12, 2), time: '1:00', service: 'vet', household: 'kim', petId: 'mochi', who: 'Mochi · Kim household', proId: 'vet-v03' }),
    V({ id: 'f9', date: D(12, 2), time: '3:00', service: 'train', household: 'brooks', petId: 'luna', who: 'Luna · Brooks household', proId: 'trainer-t01' }),
    V({ id: 'u2', date: D(12, 3), time: '9:00', window: '9–11 AM', service: 'litter', household: 'rivera', petId: 'milo', who: 'Milo · Rivera household', proId: 'pro-b02', upcomingId: 'v2', customerVisitId: 'v_002' }),
    V({ id: 'f8', date: D(12, 3), time: '10:00', service: 'yard', household: 'okafor', who: 'Okafor household · 3 dogs', proId: 'pro-c11' }),
    // ---- later
    V({ id: 'u3', date: D(12, 5), time: '1:00', window: 'afternoon', service: 'groom', household: 'rivera', who: 'Bella & Milo · Rivera household', proId: 'groomer-g02', upcomingId: 'v3' }),
    V({ id: 'l2', date: D(12, 5), time: '9:00', window: 'morning', service: 'groom', household: 'lee', petId: 'pepper', who: 'Pepper · Lee household', proId: 'groomer-g02', upcomingId: 'l2' }),
    V({ id: 'u4', date: D(12, 7), time: '9:00', window: 'morning', service: 'yard', household: 'rivera', petId: 'bella', who: 'Bella · Rivera household', proId: 'pro-a07', upcomingId: 'v4' }),
    V({ id: 'l3', date: D(12, 8), time: '2:00', window: 'afternoon', service: 'vet', household: 'lee', petId: 'pepper', who: 'Pepper · Lee household', proId: 'vet-v03', upcomingId: 'l3' }),
    V({ id: 'u5', date: D(12, 16), time: '5:00', window: '5 PM', service: 'train', household: 'rivera', petId: 'bella', who: 'Bella · Rivera household', proId: 'trainer-t01', upcomingId: 'v5' }),
    // ---- past
    V({ id: 'p1', date: D(11, 20), time: '2:00', service: 'groom', household: 'rivera', petId: 'bella', who: 'Bella · Rivera household', proId: 'groomer-g02', status: 'done' }),
    V({ id: 'p2', date: D(11, 14), time: '10:00', service: 'train', household: 'rivera', petId: 'bella', who: 'Bella · Rivera household', proId: 'trainer-t01', status: 'done' }),
    V({ id: 'p3', date: D(11, 2), time: '11:00', service: 'vet', household: 'rivera', petId: 'bella', who: 'Bella · Rivera household', proId: 'vet-v03', status: 'done' }),
    V({ id: 'p4', date: D(11, 24), time: '9:00', service: 'litter', household: 'rivera', petId: 'milo', who: 'Milo · Rivera household', proId: 'pro-b02', status: 'done' }),
    V({ id: 'p5', date: D(11, 18), time: '10:00', service: 'groom', household: 'lee', petId: 'pepper', who: 'Pepper · Lee household', proId: 'groomer-g02', status: 'done' }),
  ];
}

type State = {
  visits: OpsVisit[];
  /** how many times each visit changed (so each change posts exactly one notification) */
  versions: Record<string, number>;
  /** originals of visits moved by storm mode, so turning it off restores them */
  stormOriginal: Record<string, Pick<OpsVisit, 'date' | 'time' | 'window' | 'note'>>;
  /** customer requests to reschedule or skip: pending until the care team confirms */
  pending: Record<string, { kind: 'reschedule' | 'skip'; label: string }>;
};
const initial = (): State => ({ visits: seedVisits(), versions: {}, stormOriginal: {}, pending: {} });
export const scheduleStore = createStore<State>(initial());
export const resetSchedule = () => scheduleStore.set(initial());
export const useSchedule = () => scheduleStore.use();

/** Adds a visit (a customer booking). Returns the new visit. */
export function addVisit(v: OpsVisit): OpsVisit {
  scheduleStore.set((s) => ({ visits: [...s.visits, v] }));
  return v;
}

export const getVisit = (id: string) => scheduleStore.get().visits.find((v) => v.id === id);
const byTime = (a: OpsVisit, b: OpsVisit) => ord(a.date) - ord(b.date) || minutesOf(a.time) - minutesOf(b.time);
export const visitsOnDay = (visits: OpsVisit[], date: VDate) => visits.filter((v) => sameDate(v.date, date)).sort(byTime);
export const visitsForPro = (proId: string, visits = scheduleStore.get().visits) => visits.filter((v) => v.proId === proId).sort(byTime);
/** A Pro's route for a day (default today), in time order. */
export const routeFor = (proId: string, date: VDate = TODAY, visits = scheduleStore.get().visits) => visitsOnDay(visits, date).filter((v) => v.proId === proId);
export const visitsForHousehold = (h: HouseholdKey, visits = scheduleStore.get().visits) => visits.filter((v) => v.household === h).sort(byTime);

export const serviceName = (s: BookableServiceId) => SERVICES.find((x) => x.id === s)?.name ?? s;
export const whenLabel = (v: OpsVisit) => `${dateLabel(v.date)} · ${v.note?.includes('storm') ? `${v.window} (moved for storm)` : v.window}`;

/* ------------------------------- status ------------------------------- */

export function setStatus(id: string, status: VisitStatus) {
  scheduleStore.set((s) => ({ visits: s.visits.map((v) => (v.id === id ? { ...v, status } : v)) }));
}
/** Care Pro "Start route": every one of today's remaining visits on the route is "on the way soon". */
export function startRoute(proId: string): OpsVisit[] {
  const todays = routeFor(proId).filter((v) => v.status === 'scheduled');
  scheduleStore.set((s) => ({ visits: s.visits.map((v) => (todays.some((t) => t.id === v.id) ? { ...v, status: 'soon' as const } : v)) }));
  return todays;
}

/** The stage of the customer's visit screen (Scheduled, On the way, Arrived, Cleaning, Completed). */
export const stageOf = (status: VisitStatus) => ({ scheduled: 0, soon: 0, onway: 1, arrived: 2, done: 4 }[status]);
export function customerVisitStage(customerVisitId: string): number | null {
  const v = scheduleStore.get().visits.find((x) => x.customerVisitId === customerVisitId);
  return v ? stageOf(v.status) : null;
}

/* ----------------------------- reassign / move ----------------------------- */

export type Change = { proId?: StaffId; date?: VDate; actor?: string };
export type ChangeResult = { ok: boolean; conflict?: string };

/** Conflict text when the Pro can't perform the visit's service, else null. */
export function conflictFor(visit: OpsVisit, proId: StaffId): string | null {
  return canPerform(proId, visit.service) ? null : `${staffLabel(proId)} can’t perform ${serviceName(visit.service).toLowerCase()}.`;
}

/**
 * Reassigns a visit to another Pro and/or moves it to another day. Updates the shared schedule (so both
 * Pros' routes and the customer's visit list change) and posts ONE notification to the household when
 * it has a demo account. A conflict (the Pro can't do that service) blocks the change.
 */
export function reassign(visitId: string, change: Change): ChangeResult {
  const v = getVisit(visitId);
  if (!v) return { ok: false, conflict: 'Visit not found.' };
  const proId = change.proId ?? v.proId;
  const date = change.date ?? v.date;
  const conflict = proId !== v.proId ? conflictFor(v, proId) : null;
  if (conflict) return { ok: false, conflict };
  if (proId === v.proId && sameDate(date, v.date)) return { ok: true };
  const version = (scheduleStore.get().versions[visitId] ?? 0) + 1;
  scheduleStore.set((s) => ({
    visits: s.visits.map((x) => (x.id === visitId ? { ...x, proId, date, note: sameDate(date, v.date) ? x.note : undefined } : x)),
    versions: { ...s.versions, [visitId]: version },
  }));
  const parts: string[] = [];
  if (proId !== v.proId) parts.push(`Care team changed from ${staffLabel(v.proId)} to ${staffLabel(proId)}`);
  if (!sameDate(date, v.date)) parts.push(`moved from ${dateLabel(v.date)} to ${dateLabel(date)}`);
  logEvent({ household: v.household, petId: v.petId, actor: change.actor ?? 'Ops', kind: 'ops', text: `${serviceName(v.service)}: ${parts.join(', ')}.` });
  const dir = directoryFor(v.household);
  if (dir?.hasAccount) {
    pushNotif({
      id: `re-${visitId}-${version}`, pet: v.petId ?? 'bella', household: v.household as HouseholdId, group: 'Today',
      title: !sameDate(date, v.date) ? 'Your visit time changed' : 'Your Care Pro changed',
      body: `${serviceName(v.service)}: ${parts.join(', ')}. ${staffLabel(proId)} has your notes.`,
      kind: 'van', href: '/visits', category: 'visit',
    });
  }
  return { ok: true };
}

/**
 * Moves an upcoming stop one place earlier (-1) or later (+1) in a Pro's day by swapping the times of the two
 * neighbouring stops. Finished stops stay where they are. Returns false when there is nothing to swap with.
 */
export function reorderStop(visitId: string, dir: -1 | 1): boolean {
  const v = getVisit(visitId);
  if (!v || v.status === 'done') return false;
  const route = routeFor(v.proId, v.date).filter((x) => x.status !== 'done');
  const i = route.findIndex((x) => x.id === visitId);
  const other = route[i + dir];
  if (i < 0 || !other) return false;
  scheduleStore.set((s) => ({
    visits: s.visits.map((x) => (x.id === v.id ? { ...x, time: other.time } : x.id === other.id ? { ...x, time: v.time } : x)),
  }));
  return true;
}

/* ------------------------------- customer view ------------------------------- */

export type CustomerVisit = OpsVisit & { title: string; when: string; image?: UpcomingVisit['image'] };
const firstName = (v: OpsVisit) => v.who.split(' · ')[0];
export function customerVisits(h: HouseholdKey): { today: CustomerVisit[]; upcoming: CustomerVisit[]; past: CustomerVisit[] } {
  const dir = directoryFor(h);
  const all = visitsForHousehold(h).map((v) => ({
    ...v,
    title: `${serviceName(v.service)} · ${firstName(v)}`,
    when: whenLabel(v),
    image: (dir?.pets.find((p) => p.id === v.petId)?.image ?? dir?.pets[0]?.image) as UpcomingVisit['image'] | undefined,
  }));
  return {
    today: all.filter((v) => isToday(v.date)),
    upcoming: all.filter((v) => !isToday(v.date) && !isPast(v.date)),
    past: all.filter((v) => isPast(v.date)).reverse(),
  };
}

/** The customer's upcoming list in the shape the manage-plan screen uses (excludes today and past). */
export function upcomingVisits(h: HouseholdKey): UpcomingVisit[] {
  return customerVisits(h).upcoming
    .filter((v) => v.upcomingId)
    .map((v) => ({ id: v.upcomingId!, title: v.title, when: v.when, image: (v.image ?? 'bella') as UpcomingVisit['image'], day: v.date.d, month: v.date.m }));
}

/* ------------------------- customer change requests ------------------------- */

/** A customer asks to reschedule or skip a visit. Never "confirmed": it stays pending until ops confirms. */
export function requestChange(visitId: string, kind: 'reschedule' | 'skip', slotLabel: string, actor: string): boolean {
  const v = getVisit(visitId);
  if (!v || v.status === 'done') return false;
  const label = kind === 'skip' ? 'Skip requested · pending confirmation' : `Move to ${slotLabel} · pending confirmation`;
  scheduleStore.set((s) => ({ pending: { ...s.pending, [visitId]: { kind, label } } }));
  logEvent({ household: v.household, petId: v.petId, actor, kind: 'request', text: `${serviceName(v.service)} ${dateLabel(v.date)}: ${label.toLowerCase()}.` });
  return true;
}
export const pendingOf = (visitId: string) => scheduleStore.get().pending[visitId];

/* --------------------------------- storm mode --------------------------------- */

export const STORM_MOVE = { date: D(12, 1), window: 'morning (moved for storm)' };

/** Moves one yard visit (the next one) of each given household, remembering the original. Returns moved visit ids. */
export function applyStorm(households: HouseholdKey[]): string[] {
  const moved: string[] = [];
  const s = scheduleStore.get();
  const visits = s.visits.map((v) => ({ ...v }));
  const original: State['stormOriginal'] = {};
  for (const h of households) {
    const next = visits.filter((v) => v.household === h && v.service === 'yard' && !isPast(v.date) && !isToday(v.date) && v.status !== 'done').sort(byTime)[0];
    if (!next) continue;
    original[next.id] = { date: next.date, time: next.time, window: next.window, note: next.note };
    next.date = STORM_MOVE.date;
    next.window = STORM_MOVE.window;
    next.note = 'moved for storm';
    moved.push(next.id);
  }
  scheduleStore.set({ visits, stormOriginal: original });
  return moved;
}
export function clearStorm() {
  const orig = scheduleStore.get().stormOriginal;
  scheduleStore.set((s) => ({ visits: s.visits.map((v) => (orig[v.id] ? { ...v, ...orig[v.id] } : v)), stormOriginal: {} }));
}

/* ---------------------------------- dispatch ---------------------------------- */

export type DispatchKind = 'issue' | 'done' | 'live' | 'sched';
export type DispatchLine = { id: string; time: string; household: string; householdKey: HouseholdKey; service: string; pro: string; proId: StaffId; status: string; kind: DispatchKind };
/** Today's dispatch board, computed from the schedule. */
export function dispatchToday(visits = scheduleStore.get().visits): DispatchLine[] {
  return visitsOnDay(visits, TODAY).map((v) => {
    const kind: DispatchKind = v.flag === 'issue' && v.status === 'done' ? 'issue' : v.status === 'done' ? 'done' : v.status === 'onway' || v.status === 'arrived' ? 'live' : 'sched';
    const status = v.flag === 'issue' && v.status === 'done' ? 'Issue reported' : v.status === 'done' ? 'Completed' : v.status === 'onway' ? 'On the way' : v.status === 'arrived' ? (v.service === 'train' ? 'In session' : 'Arrived') : v.status === 'soon' ? 'On the way soon' : 'Scheduled';
    const who = directoryFor(v.household);
    const pet = v.who.split(' · ')[0];
    return { id: v.id, time: v.time, household: v.petId ? `${who?.surname ?? v.household} · ${pet}` : v.who.replace(' household', ''), householdKey: v.household, service: v.service === 'vet' ? 'Home vet (independent)' : serviceName(v.service), pro: staffLabel(v.proId), proId: v.proId, status, kind };
  });
}

export const allStaffRoutes = () => STAFF.map((s) => ({ staff: s, route: routeFor(s.id) }));
export const knownHouseholds = DIRECTORY.map((d) => d.key);
