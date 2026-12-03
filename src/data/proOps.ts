import { daysFromToday } from './today';
import { HouseholdId } from './accounts';
import { proMessage } from './chatStore';
import { createStore } from './createStore';
import { directoryFor } from './households';
import { completeStop, pushNotif } from './moments';
import { proStore } from './proStore';
import { stopDefFor } from './routes';
import { OpsVisit, TODAY, getVisit, isToday, routeFor, scheduleStore, startRoute, visitsForPro } from './schedule';
import { staffLabel } from './staff';
import { logEvent } from './timeline';

/**
 * The working day for care-team members: supplies, starting the route, quick messages, offline mode and
 * the end-of-day summary. Everything a Pro does here is shared with the customer and ops through the other
 * stores, so switching accounts shows the effect.
 */
export const SUPPLIES: Record<'pro' | 'trainer' | 'vet', { id: string; label: string; needed: boolean }[]> = {
  pro: [
    { id: 'bags', label: 'Waste bags', needed: true },
    { id: 'gloves', label: 'Gloves', needed: true },
    { id: 'sanitiser', label: 'Hand sanitizer', needed: true },
    { id: 'groomkit', label: 'Grooming kit (only if grooming today)', needed: false },
  ],
  trainer: [
    { id: 'treats', label: 'Treat pouch', needed: true },
    { id: 'clicker', label: 'Clicker', needed: true },
    { id: 'mat', label: 'Settle mat', needed: false },
  ],
  vet: [
    { id: 'exam', label: 'Exam kit', needed: true },
    { id: 'cooler', label: 'Vaccine cooler', needed: true },
    { id: 'sharps', label: 'Sharps container', needed: true },
  ],
};
export const WEATHER_ALERT = 'Demo weather alert: light rain after 3 PM. Pack a towel. If a visit has to move, your coordinator will message the household.';

export const QUICK_MESSAGES = [
  { key: 'onway', label: 'I’m on my way' },
  { key: 'arrived', label: 'I’ve arrived' },
  { key: 'late', label: 'Running about 10 minutes late' },
  { key: 'gate', label: 'Gate was open when I arrived' },
  { key: 'photos', label: 'Photos are in your report' },
] as const;
export type QuickKey = (typeof QUICK_MESSAGES)[number]['key'];

export type QueueItem = { id: string; kind: 'visit' | 'message' | 'route' | 'reaction'; label: string; payload: Record<string, string> };
export type Reaction = { id: string; proId: string; visitId: string; reactionId: string; label: string };
export type SentMessage = { id: string; proId: string; stopId: string; household: string; text: string; queued: boolean };

type State = {
  supplies: Record<string, boolean>;
  started: Record<string, boolean>;
  offline: boolean;
  syncing: boolean;
  queue: QueueItem[];
  messages: SentMessage[];
  reactions: Reaction[];
};
const initial = (): State => ({ supplies: {}, started: {}, offline: false, syncing: false, queue: [], messages: [], reactions: [] });
export const proOpsStore = createStore<State>(initial());
export const resetProOps = () => proOpsStore.set(initial());
export const useProOps = () => proOpsStore.use();

const qid = () => `q${proOpsStore.get().queue.length + 1}-${Date.now() % 100000}`;
const enqueue = (item: Omit<QueueItem, 'id'>) => proOpsStore.set((s) => ({ queue: [...s.queue, { ...item, id: qid() }] }));
const accountHousehold = (h: string): h is HouseholdId => directoryFor(h)?.hasAccount === true;

/* ---------------------------------- supplies ---------------------------------- */
export const toggleSupply = (id: string) => proOpsStore.set((s) => ({ supplies: { ...s.supplies, [id]: !s.supplies[id] } }));
export function suppliesReady(kind: 'pro' | 'trainer' | 'vet') {
  const s = proOpsStore.get().supplies;
  return SUPPLIES[kind].filter((x) => x.needed).every((x) => s[x.id]);
}

/* -------------------------------- start of day -------------------------------- */
/** The effects of starting the route: today's remaining visits are "on the way soon" and each household is told. */
function applyStart(proId: string) {
  const started = startRoute(proId);
  proStore.set({ onRoute: true });
  for (const v of started) {
    if (!accountHousehold(v.household)) continue;
    pushNotif({
      id: `rs-${v.household}-${proId}`, pet: v.petId ?? 'bella', household: v.household, group: 'Today',
      title: `${staffLabel(proId)} is on the way soon`, body: `Your ${v.time} visit is next on the route. You’ll get an update when they leave.`,
      kind: 'van', href: '/visits', category: 'visit',
    });
    logEvent({ household: v.household, petId: v.petId, actor: staffLabel(proId), kind: 'visit', text: 'Started the route. Visit is on the way soon.' });
  }
  return started;
}
export function startDay(proId: string) {
  if (proOpsStore.get().started[proId]) return [] as OpsVisit[];
  proOpsStore.set((s) => ({ started: { ...s.started, [proId]: true } }));
  if (proOpsStore.get().offline) {
    proStore.set({ onRoute: true });
    enqueue({ kind: 'route', label: 'Route started', payload: { proId } });
    return [];
  }
  return applyStart(proId);
}

/* ------------------------------ quick messages ------------------------------ */
export function sendQuick(proId: string, stopId: string, key: QuickKey): 'sent' | 'queued' | 'no-visit' {
  const v = getVisit(stopId);
  const msg = QUICK_MESSAGES.find((m) => m.key === key);
  if (!v || !msg) return 'no-visit';
  const queued = proOpsStore.get().offline;
  const sent: SentMessage = { id: `m${proOpsStore.get().messages.length + 1}`, proId, stopId, household: v.household, text: msg.label, queued };
  proOpsStore.set((s) => ({ messages: [...s.messages, sent] }));
  if (queued) {
    enqueue({ kind: 'message', label: `Message: ${msg.label}`, payload: { proId, household: v.household, text: msg.label } });
    return 'queued';
  }
  proMessage(v.household, staffLabel(proId), msg.label);
  return 'sent';
}

/* --------------------------------- completing --------------------------------- */
/** A Pro completes a visit. Offline, it waits in the queue and the customer sees it after sync. */
export function completeVisit(stopId: string) {
  proStore.set((s) => ({ completed: { ...s.completed, [stopId]: true } }));
  if (proOpsStore.get().offline) {
    const v = getVisit(stopId);
    enqueue({ kind: 'visit', label: `Visit completed${v ? `: ${v.who.split(' · ')[0]}` : ''}`, payload: { stopId } });
    const stop = v ? stopDefFor(v) : null;
    const photos = stop ? stop.tasks.filter((t) => t.photo).length : 0;
    if (photos) enqueue({ kind: 'visit', label: `${photos} photos`, payload: { stopId: '', photos: String(photos) } });
    return 'queued' as const;
  }
  completeStop(stopId);
  return 'done' as const;
}

/* ------------------------------- offline and sync ------------------------------- */
export const queueCount = () => proOpsStore.get().queue.length;
export function setOffline(on: boolean) {
  if (on) return proOpsStore.set({ offline: true });
  const queue = proOpsStore.get().queue;
  proOpsStore.set({ offline: false, queue: [], syncing: queue.length > 0 });
  for (const q of queue) {
    if (q.kind === 'visit' && q.payload.stopId) completeStop(q.payload.stopId);
    else if (q.kind === 'message') proMessage(q.payload.household, staffLabel(q.payload.proId), q.payload.text);
    else if (q.kind === 'route') applyStart(q.payload.proId);
  }
  proOpsStore.set((s) => ({ messages: s.messages.map((m) => ({ ...m, queued: false })) }));
  if (queue.length) setTimeout(() => proOpsStore.set({ syncing: false }), 1400);
}

/* ---------------------------------- reactions ---------------------------------- */
/** A customer's thank-you reaction on a visit, credited to the Pro who did it. */
export function thankPro(customerVisitId: string, reactionId: string, label: string) {
  const v = scheduleStore.get().visits.find((x) => x.customerVisitId === customerVisitId);
  if (!v) return;
  proOpsStore.set((s) => ({ reactions: [...s.reactions.filter((r) => !(r.visitId === v.id && r.reactionId === reactionId)), { id: `r${s.reactions.length + 1}`, proId: v.proId, visitId: v.id, reactionId, label }] }));
  logEvent({ household: v.household, petId: v.petId, actor: 'Customer', kind: 'visit', text: `Sent a thank-you (${label}) to ${staffLabel(v.proId)}.` });
}

/* ----------------------------------- summary ----------------------------------- */
export function daySummary(proId: string) {
  const route = routeFor(proId);
  const done = route.filter((v) => v.status === 'done');
  const stops = done.map(stopDefFor);
  const issues = proStore.get().issues.filter((i) => route.some((v) => v.id === i.stopId));
  const reactions = proOpsStore.get().reactions.filter((r) => r.proId === proId);
  const tomorrow = visitsForPro(proId).find((v) => !isToday(v.date) && v.date.m * 100 + v.date.d > TODAY.m * 100 + TODAY.d);
  return {
    total: route.length,
    done: done.length,
    photos: stops.reduce((a, s) => a + s.tasks.filter((t) => t.photo).length, 0),
    issues: issues.length,
    thanks: reactions.length,
    reactionLabels: reactions.map((r) => r.label),
    tomorrow,
  };
}

/* ----------------------------------- badges ----------------------------------- */
export type Badge = { id: string; title: string; sub: string; count: number; goal: number; earned: boolean };
/** Weekly recognition computed from demo data (visits done this week, reactions, photo reports). */
export function badges(proId: string): Badge[] {
  const week = scheduleStore.get().visits.filter((v) => v.proId === proId && v.status === 'done' && daysFromToday(v.date) >= -4 && daysFromToday(v.date) <= 2);
  const reactions = proOpsStore.get().reactions.filter((r) => r.proId === proId);
  const photoVisits = week.filter((v) => stopDefFor(v).tasks.some((t) => t.photo) || v.service === 'litter').length;
  const mk = (id: string, title: string, sub: string, count: number, goal: number): Badge => ({ id, title, sub, count, goal, earned: count >= goal });
  return [
    mk('ontime', 'On-time week', 'Arrive in the window, five visits', week.length, 5),
    mk('stars', 'Five-star visits', 'Thank-you reactions from customers', reactions.length + 1, 2),
    mk('photos', 'Photo reports complete', 'Every visit report has its photos', photoVisits, 5),
  ];
}
