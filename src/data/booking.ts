import type { HouseholdId } from './accounts';
import { fmtMin } from './careCore';
import { createStore } from './createStore';
import { HouseholdKey, directoryFor } from './households';
import { pushNotif } from './notifFeed';
import { isProVerified } from './pros';
import { OpsVisit, VDate, addVisit, dowOf, isPast, isToday, minutesOf, scheduleStore, serviceName, visitsForHousehold, sameDate } from './schedule';
import { STAFF } from './staff';
import { TODAY_ISO, TODAY_MONTH, addIsoDays, labelOfIso } from './today';
import { logEvent } from './timeline';
import { BookableServiceId, addOnPrice, optionOf } from '../pricing/services';
import type { PlanInput } from '../pricing';

/**
 * Booking: service, then time slot, then confirm. Pure helpers over the one schedule. Every slot shows a verified Pro who
 * covers the ZIP, does the service and is free at that time. Prices are demo prices from src/pricing. Payment is ALWAYS
 * pending: there is no backend, so nothing is ever "confirmed" or "paid".
 */
export type BookTile = 'scoop' | 'groom' | 'vet' | 'train';
export const BOOK_TILES: { id: BookTile; label: string }[] = [
  { id: 'scoop', label: 'Scoop' }, { id: 'groom', label: 'Groom' }, { id: 'vet', label: 'Vet' }, { id: 'train', label: 'Train' },
];

/** The service a tile means for a pet. Scoop is yard care for dogs and litter care for cats; training is dogs only. */
export function serviceForTile(tile: BookTile, species: 'dog' | 'cat'): BookableServiceId | null {
  if (tile === 'scoop') return species === 'dog' ? 'yard' : 'litter';
  if (tile === 'train') return species === 'dog' ? 'train' : null;
  return tile;
}

export const SLOT_TIMES = ['9:00', '11:00', '1:00', '3:00'];
export const SLOT_DAYS = 5;
export type Slot = { id: string; date: VDate; iso: string; dayLabel: string; time: string; label: string; proId: string };

const vdateOf = (iso: string): VDate => ({ m: Number(iso.slice(5, 7)), d: Number(iso.slice(8, 10)) });
const DOW_LONG = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** Pros who can take this service in this ZIP right now: verified, cover the ZIP, do the service. */
export function eligiblePros(service: BookableServiceId, zip: string) {
  return STAFF.filter((s) => s.services.includes(service) && s.areas.includes(zip) && isProVerified(s.id));
}

/** Open slots for the next days, each with one available verified Pro (the one with the lightest day). */
export function slotsFor(service: BookableServiceId, zip: string, visits: OpsVisit[] = scheduleStore.get().visits, days = SLOT_DAYS, only?: string): Slot[] {
  const pros = eligiblePros(service, zip).filter((p) => !only || p.id === only);
  const out: Slot[] = [];
  for (let n = 1; n <= days; n++) {
    const iso = addIsoDays(TODAY_ISO, n);
    const date = vdateOf(iso);
    const dow = dowOf(date);
    const free = pros.filter((p) => p.availability.find(([d]) => d === dow)?.[1] !== 'Off');
    for (const time of SLOT_TIMES) {
      const open = free
        .filter((p) => !visits.some((v) => v.proId === p.id && sameDate(v.date, date) && minutesOf(v.time) === minutesOf(time)))
        .sort((a, b) => visits.filter((v) => v.proId === a.id && sameDate(v.date, date)).length - visits.filter((v) => v.proId === b.id && sameDate(v.date, date)).length);
      if (open[0]) out.push({ id: `${iso}-${time}`, date, iso, dayLabel: labelOfIso(iso), time, label: fmtMin(minutesOf(time)), proId: open[0].id });
    }
  }
  return out;
}

/* ------------------------------- included or add-on ------------------------------- */

/** How many of a service the plan includes in a month. */
export function monthlyAllowance(plan: PlanInput, service: BookableServiceId, pets: { dogs: number; cats: number }): number {
  const o = optionOf(plan, service);
  if (o === 0) return 0;
  switch (service) {
    case 'yard': return [0, 4, 8, 12][o];
    case 'litter': return [0, 2, 4, 8][o];
    case 'groom': return o * (plan.groomPets ?? pets.dogs + pets.cats);
    case 'vet': return 1;
    case 'train': return 2;
  }
}
export const usedThisMonth = (household: HouseholdKey, service: BookableServiceId, visits = scheduleStore.get().visits) =>
  visits.filter((v) => v.household === household && v.service === service && v.date.m === TODAY_MONTH && !v.booking?.programId).length;

export type Quote = { uses: 'included' | 'addon'; price: number; remaining: number; allowance: number; line: string };
export const usd = (n: number) => `$${Number.isInteger(n) ? n : n.toFixed(2)}`;

export function quoteBooking(plan: PlanInput, service: BookableServiceId, household: HouseholdKey, pets: { dogs: number; cats: number }, visits = scheduleStore.get().visits): Quote {
  const allowance = monthlyAllowance(plan, service, pets);
  const remaining = Math.max(0, allowance - usedThisMonth(household, service, visits));
  const noun = { yard: 'scoop', litter: 'scoop', groom: 'groom', vet: 'vet visit', train: 'training session' }[service];
  return remaining > 0
    ? { uses: 'included', price: 0, remaining, allowance, line: `Uses 1 included ${noun}` }
    : { uses: 'addon', price: addOnPrice(service), remaining: 0, allowance, line: `Add-on: ${usd(addOnPrice(service))} · demo` };
}

/** What a Home tile says: what the plan still includes this month, the next scoop, or a "from" price. */
export function tileLine(tile: BookTile, service: BookableServiceId | null, plan: PlanInput, household: HouseholdKey, pets: { dogs: number; cats: number }, visits = scheduleStore.get().visits): string {
  if (!service) return 'Dogs only';
  if (tile === 'scoop') {
    const next = visitsForHousehold(household, visits).find((v) => v.service === service && v.status !== 'done' && !isPast(v.date));
    if (next) return `Next scoop ${isToday(next.date) ? 'today' : dowOf(next.date)}`;
  }
  const q = quoteBooking(plan, service, household, pets, visits);
  if (q.uses === 'included' && tile === 'groom') return `${q.remaining} groom${q.remaining === 1 ? '' : 's'} included`;
  if (q.uses === 'included') return `${q.remaining} included`;
  if (service === 'train') return `${usd(addOnPrice(service))} a session · demo`;
  return `from ${usd(addOnPrice(service))} · demo`;
}

/* ------------------------------------ booking ------------------------------------ */

type BookingState = { seq: number; last: string | null; ratings: Record<string, number> };
export const bookingStore = createStore<BookingState>({ seq: 1, last: null, ratings: {} });
export const resetBooking = () => bookingStore.set({ seq: 1, last: null, ratings: {} });

export type BookInput = { household: HouseholdId; petId: string; service: BookableServiceId; slot: Slot; quote: Quote; programId?: string; sessionNo?: number; price?: number };

/** Adds the booking to the shared schedule (so Visits, the Pro's route and Admin all show it). Payment stays pending. */
export function bookVisit(i: BookInput): OpsVisit {
  const n = bookingStore.get().seq;
  bookingStore.set({ seq: n + 1 });
  const dir = directoryFor(i.household);
  const pet = dir?.pets.find((p) => p.id === i.petId);
  const id = `bk-${n}`;
  const visit = addVisit({
    id, date: i.slot.date, time: i.slot.time, window: i.slot.label, service: i.service, household: i.household, petId: i.petId,
    who: `${pet?.name ?? i.petId} · ${dir?.surname ?? i.household} household`, proId: i.slot.proId as OpsVisit['proId'], status: 'scheduled',
    booking: { uses: i.programId ? 'program' : i.quote.uses, price: i.price ?? i.quote.price, payment: 'pending', programId: i.programId, sessionNo: i.sessionNo },
  });
  bookingStore.set({ last: id });
  if (!i.programId || i.sessionNo === 1) {
    pushNotif({ id: `bk-n-${n}`, pet: i.petId, household: i.household, group: 'Today', title: `${serviceName(i.service)} requested for ${pet?.name ?? i.petId}`, body: `${i.slot.dayLabel} · ${i.slot.label}. Payment pending.`, kind: 'van', href: '/visits', category: 'visit' });
  }
  logEvent({ household: i.household, petId: i.petId, actor: 'Owner', kind: 'request', text: `${serviceName(i.service)} booked for ${i.slot.dayLabel} at ${i.slot.label}. Payment pending.` });
  return visit;
}

/** One-tap rating of a finished visit (1 to 5). */
export const rateVisit = (visitId: string, stars: number) => bookingStore.set((s) => ({ ratings: { ...s.ratings, [visitId]: Math.max(1, Math.min(5, Math.round(stars))) } }));
export const ratingOf = (visitId: string) => bookingStore.get().ratings[visitId] ?? 0;
export const useBooking = () => bookingStore.use();
