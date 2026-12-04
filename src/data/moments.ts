import { shiftText } from './today';
import { healthHref } from './healthLinks';
import { HouseholdId, HOUSEHOLD_PETS } from './accounts';
import { Notif } from './appContent';
import { feedStore, notifsFor, pushNotif, resetFeed, useNotifsFor } from './notifFeed';
import { farewellStore } from './appState';
import { createStore } from './createStore';
import { directoryFor, DIRECTORY, HouseholdKey } from './households';
import { STORM_MOVE, applyStorm, clearStorm, dateLabel, getVisit, serviceName, upcomingVisits, whenLabel, setStatus } from './schedule';
import { logEvent } from './timeline';
import { recordVaccine } from './petRecords';
import { STOP_TO_CUSTOMER_VISIT } from './proContent';
import type { UpcomingVisit } from './types';

/**
 * Cross-role moments. One in-memory store shared by every role, so signing in as someone else shows
 * what the previous person did: a completed visit, a vaccine record, assigned homework, a storm move.
 * All demo data; nothing leaves the device.
 */
export type HomeworkItem = { id: string; household: HouseholdId; slug: string; title: string; note: string; from: string; time: string };
export type VaccineRecord = { id: string; petId: string; name: string; given: string; by: string };
export type VetNote = { id: string; petId: string; text: string; time: string };
export type TrainerNote = { id: string; sessionId: string; text: string; time: string };
type Moved = { when: string; day: number; month: number };

type State = {
  visitsDone: Record<string, boolean>;
  vaccines: VaccineRecord[];
  vetNotes: VetNote[];
  homework: HomeworkItem[];
  trainerNotes: TrainerNote[];
  storm: boolean;
  stormMoved: Record<string, Moved>;
};

const initial = (): State => ({ visitsDone: {}, vaccines: [], vetNotes: [], homework: [], trainerNotes: [], storm: false, stormMoved: {} });
export const momentsStore = createStore<State>(initial());
export const resetMoments = () => {
  momentsStore.set(initial());
  resetFeed();
};
export { feedStore, notifsFor, pushNotif, useNotifsFor };

const TODAY = 'Today' as const;
const directoryOf = () => Object.fromEntries(DIRECTORY.map((d) => [d.key, d]));
const householdOfPet = (petId: string): HouseholdId | undefined =>
  (Object.keys(HOUSEHOLD_PETS) as HouseholdId[]).find((h) => HOUSEHOLD_PETS[h].includes(petId));
const petName = (petId: string) => petId.charAt(0).toUpperCase() + petId.slice(1);

/** True when any pet in the household is in farewell mode: no promotions, reminders or storm messages. */
export function householdInFarewell(h: HouseholdId): boolean {
  const pets = farewellStore.get().pets;
  return HOUSEHOLD_PETS[h].some((p) => pets[p]);
}

/* ----------------------------- Care Pro completes a visit ----------------------------- */

export function completeStop(stopId: string) {
  setStatus(stopId, 'done');
  const link = STOP_TO_CUSTOMER_VISIT[stopId];
  if (!link) return;
  momentsStore.set((s) => ({ visitsDone: { ...s.visitsDone, [link.visitId]: true } }));
  pushNotif({
    id: `mv-${link.visitId}`, pet: link.petId, household: link.household, group: TODAY, time: 'Just now',
    title: `${petName(link.petId)}’s yard visit is complete`, body: 'Your report card is ready: yard after, gate closed.',
    kind: 'van', href: `/visits/${link.visitId}`, ring: true, category: 'visit',
  });
  logEvent({ household: link.household, petId: link.petId, actor: 'Pro A-07', kind: 'visit', text: 'Yard visit completed. Report card sent.' });
}
export const isVisitDone = (visitId: string) => !!momentsStore.get().visitsDone[visitId];

/* ----------------------------- Vet adds a vaccine record ----------------------------- */

export function addVaccine(petId: string, name: string, by = 'Independent vet V-03') {
  const h = householdOfPet(petId);
  if (!h) return;
  const id = `vac-${petId}-${name.toLowerCase()}`;
  momentsStore.set((s) => ({ vaccines: [...s.vaccines.filter((v) => v.id !== id), { id, petId, name, given: shiftText('Nov 27'), by }] }));
  // keep the Health hub's records in step with the legacy wallet (the notification and timeline entry below are the only ones sent)
  recordVaccine({ petId, name, product: '', lot: '', expiresOn: '2027-11-30', nextDue: '2027-11-27', silent: true });
  pushNotif({
    id: `n-${id}`, pet: petId, household: h, group: TODAY, time: 'Just now',
    title: `${name} added to ${petName(petId)}’s health wallet`, body: 'Recorded today by an independent licensed veterinarian.',
    kind: 'shield', href: healthHref(petId, 'vaccines'), category: 'health',
  });
  logEvent({ household: h, petId, actor: by, kind: 'health', text: `${name} vaccine recorded (given today).` });
}
export function addVetNote(petId: string, text: string) {
  const t = text.trim();
  if (!t) return;
  momentsStore.set((s) => ({ vetNotes: [{ id: `vn-${s.vetNotes.length + 1}`, petId, text: t, time: shiftText('Nov 27') }, ...s.vetNotes] }));
  const h = householdOfPet(petId);
  if (h) logEvent({ household: h, petId, actor: 'Independent vet V-03', kind: 'health', text: 'Home vet visit notes added to the health wallet.' });
}
export const vaccinesFor = (petId: string) => momentsStore.get().vaccines.filter((v) => v.petId === petId);

/* ----------------------------- Trainer assigns homework ----------------------------- */

export function addTrainerNote(sessionId: string, text: string) {
  const t = text.trim();
  if (!t) return;
  momentsStore.set((s) => ({ trainerNotes: [{ id: `tn-${s.trainerNotes.length + 1}`, sessionId, text: t, time: shiftText('Nov 27') }, ...s.trainerNotes] }));
}
export function assignHomework(household: HouseholdId, slug: string, title: string, note = '') {
  const id = `hw-${household}-${slug}`;
  momentsStore.set((s) => ({
    homework: [{ id, household, slug, title, note: note.trim(), from: 'Trainer T-01', time: shiftText('Nov 27') }, ...s.homework.filter((h) => h.id !== id)],
  }));
  pushNotif({
    id: `n-${id}`, pet: HOUSEHOLD_PETS[household][0], household, group: TODAY, time: 'Just now',
    title: `New homework: ${title}`, body: 'Assigned by your trainer. Tap to open the lesson.', kind: 'book', href: `/care/lesson/${slug}`, category: 'lesson',
  });
  logEvent({ household, petId: HOUSEHOLD_PETS[household][0], actor: 'Trainer T-01', kind: 'lesson', text: `Homework assigned: ${title}.` });
}
export const homeworkFor = (household: HouseholdId) => momentsStore.get().homework.filter((h) => h.household === household);

/* --------------------------------- Storm mode --------------------------------- */

const ACCOUNT_HOUSEHOLDS: HouseholdId[] = ['rivera', 'lee', 'carter'];

/**
 * Storm mode moves the next outdoor (yard care) visit of every household to the next free slot and sends
 * ONE message per household that has a demo account. Households in farewell mode are never messaged and
 * their visits are not moved. The schedule is the single source of truth (see schedule.ts).
 */
export function setStorm(on: boolean) {
  if (!on) {
    clearStorm();
    momentsStore.set({ storm: false, stormMoved: {} });
    return;
  }
  clearStorm();
  const eligible = (Object.keys(directoryOf()) as HouseholdKey[]).filter((h) => !(ACCOUNT_HOUSEHOLDS as string[]).includes(h) || !householdInFarewell(h as HouseholdId));
  const moved = applyStorm(eligible);
  momentsStore.set({ storm: true, stormMoved: Object.fromEntries(moved.map((id) => [id, { when: STORM_MOVE.window, day: STORM_MOVE.date.d, month: STORM_MOVE.date.m }])) });
  for (const id of moved) {
    const v = getVisit(id)!;
    if (!(ACCOUNT_HOUSEHOLDS as string[]).includes(v.household)) continue;
    const h = v.household as HouseholdId;
    pushNotif({
      id: `storm-${h}`, pet: HOUSEHOLD_PETS[h][0], household: h, group: TODAY,
      title: 'Weather: your yard visit moved', body: `${serviceName(v.service)} · ${v.who.split(' · ')[0]} is now ${whenLabel(v)}. Nothing for you to do.`,
      kind: 'cloud', href: '/plan/manage', category: 'info',
    });
    logEvent({ household: h, petId: v.petId, actor: 'Ops', kind: 'weather', text: `Storm mode moved the yard visit to ${dateLabel(v.date)}.` });
  }
}

/** Upcoming visits for a household with any storm or reassignment changes applied. */
export function upcomingFor(h: HouseholdId): UpcomingVisit[] {
  return upcomingVisits(h);
}

export const useHomework = (household: HouseholdId) => momentsStore.use().homework.filter((h) => h.household === household);
