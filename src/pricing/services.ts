import {
  EXTRA_CAT,
  EXTRA_DOG,
  GROOM_LABELS,
  GROOM_PER_SESSION,
  LITTER_LABELS,
  LITTER_PRICES,
  PlanInput,
  PlanQuote,
  TRAIN_PRICE,
  VET_PRICE,
  YARD_LABELS,
  YARD_PRICES,
  quotePlan,
} from './index';

/**
 * Service-level helpers built on the one pricing engine. Nothing here invents a price: every number
 * is read from the constants in ./index or computed by quotePlan. All values are demonstration pricing.
 */
export type BookableServiceId = 'yard' | 'litter' | 'groom' | 'vet' | 'train';
export type ServiceId = BookableServiceId | 'farewell';
export type PetSpecies = 'dog' | 'cat';

export const BOOKABLE: BookableServiceId[] = ['yard', 'litter', 'groom', 'vet', 'train'];

/** Which species each service is for. Farewell is care, not a product, but still covers both. */
export const SERVICE_SPECIES: Record<ServiceId, PetSpecies[]> = {
  yard: ['dog'],
  litter: ['cat'],
  groom: ['dog', 'cat'],
  vet: ['dog', 'cat'],
  train: ['dog'],
  farewell: ['dog', 'cat'],
};

export const isBookable = (id: ServiceId): id is BookableServiceId => id !== 'farewell';
export const isEligible = (id: ServiceId, species: PetSpecies) => SERVICE_SPECIES[id].includes(species);

/** Cheapest monthly price for a service: one pet, lowest option. */
export function fromPrice(id: BookableServiceId): number {
  switch (id) {
    case 'yard':
      return YARD_PRICES[1];
    case 'litter':
      return LITTER_PRICES[1];
    case 'groom':
      return GROOM_PER_SESSION; // one pet, one session a month
    case 'vet':
      return VET_PRICE;
    case 'train':
      return TRAIN_PRICE;
  }
}

/** Option indexes accepted by the engine for each service (0 is always "off"). */
export const MAX_OPTION: Record<BookableServiceId, number> = { yard: 3, litter: 3, groom: 2, vet: 1, train: 1 };

/**
 * Visits (or sessions) in a typical 4-week month for an option.
 * yard: option = visits per week. litter: 1 every 2 weeks, 2 weekly, 3 twice weekly.
 * groom: sessions per month. vet: an exam every three months (1/3). train: two sessions a month.
 */
export function visitsPerMonth(id: BookableServiceId, option: number): number {
  const o = Math.max(0, Math.min(MAX_OPTION[id], Math.floor(option) || 0));
  if (o === 0) return 0;
  switch (id) {
    case 'yard':
      return o * 4;
    case 'litter':
      return [0, 2, 4, 8][o];
    case 'groom':
      return o;
    case 'vet':
      return 1 / 3;
    case 'train':
      return 2;
  }
}

/** Current option of a service in a plan (0 when off). */
export function optionOf(plan: PlanInput, id: BookableServiceId): number {
  const v = id === 'yard' ? plan.yard : id === 'litter' ? plan.litter : id === 'groom' ? plan.groom : id === 'vet' ? plan.vet : plan.train;
  return typeof v === 'boolean' ? (v ? 1 : 0) : v;
}

/** True when the service is on AND the household has an eligible pet (so it actually appears in the quote). */
export function isInPlan(plan: PlanInput, id: BookableServiceId): boolean {
  return quotePlan(plan).lines.some((l) => l.key === id);
}

/** Monthly amount for one service in a plan, including its per-extra-pet line. 0 if not in the plan. */
export function serviceAmount(plan: PlanInput, id: BookableServiceId): number {
  const q = quotePlan(plan);
  const extra = id === 'yard' ? 'extraDogs' : id === 'litter' ? 'extraCats' : null;
  return q.lines.filter((l) => l.key === id || l.key === extra).reduce((a, l) => a + l.amount, 0);
}

/** The plan with exactly one service set to `option` (engine rules still apply). */
export function withOption(plan: PlanInput, id: BookableServiceId, option: number): PlanInput {
  const o = Math.max(0, Math.min(MAX_OPTION[id], Math.floor(option) || 0));
  const patch: Partial<PlanInput> =
    id === 'vet' ? { vet: o > 0 } : id === 'train' ? { train: o > 0 } : { [id]: o };
  return { ...plan, ...patch };
}

/** Price of one service alone for a household, using the engine (extras included). */
export function priceFor(id: BookableServiceId, option: number, household: { dogs: number; cats: number }): number {
  const base: PlanInput = { dogs: household.dogs, cats: household.cats, yard: 0, litter: 0, groom: 0, vet: false, train: false };
  return serviceAmount(withOption(base, id, option), id);
}

export const EXTRA_PET_PRICE = { dog: EXTRA_DOG, cat: EXTRA_CAT } as const;

/* ------------------------------ presets ------------------------------ */

export type PresetId = 'essentials' | 'busy' | 'wholelife';
export type Household = { dogs: number; cats: number };

export const PRESETS: { id: PresetId; name: string; blurb: string }[] = [
  { id: 'essentials', name: 'Essentials', blurb: 'Yard care weekly for dogs, litter care weekly for cats.' },
  { id: 'busy', name: 'Busy household', blurb: 'Essentials plus grooming at home once a month.' },
  { id: 'wholelife', name: 'Whole-life care', blurb: 'Busy household plus home vet care, and training for dogs.' },
];

/** The plan input a preset stands for. Services a species cannot use are simply left to the engine to ignore. */
export function presetInput(id: PresetId, household: Household): PlanInput {
  const base: PlanInput = {
    dogs: household.dogs,
    cats: household.cats,
    yard: household.dogs > 0 ? 1 : 0,
    litter: household.cats > 0 ? 2 : 0,
    groom: 0,
    vet: false,
    train: false,
  };
  if (id === 'essentials') return base;
  if (id === 'busy') return { ...base, groom: 1 };
  return { ...base, groom: 1, vet: true, train: household.dogs > 0 };
}

/** Preset quote: exactly quotePlan of the preset's input, so presets can never drift from the engine. */
export function quotePreset(id: PresetId, household: Household): PlanQuote {
  return quotePlan(presetInput(id, household));
}

/** True when a plan's service levels equal the preset's (pet counts are taken from the plan). */
export function matchesPreset(plan: PlanInput, id: PresetId): boolean {
  const p = presetInput(id, { dogs: plan.dogs, cats: plan.cats });
  return (
    quotePlan(plan).total === quotePlan(p).total &&
    BOOKABLE.every((s) => isInPlan(plan, s) === isInPlan(p, s) && (!isInPlan(p, s) || optionOf(plan, s) === optionOf(p, s)))
  );
}

/* --------------------- applying a service to a plan --------------------- */

export type Assignment = { dogs: number; cats: number };

/**
 * The plan after setting one service to `option` for the selected pets (counts of eligible pets).
 * Assignment extras are only stored when they differ from "all pets", so a default plan stays default.
 * option 0 removes the service and clears its assignment.
 */
export function applyService(plan: PlanInput, id: BookableServiceId, option: number, selected: Assignment): PlanInput {
  const next = withOption(plan, id, option);
  const clear = option === 0;
  const same = (n: number, total: number) => (clear || n >= total ? undefined : n);
  if (id === 'yard') next.yardDogs = same(selected.dogs, plan.dogs);
  if (id === 'litter') next.litterCats = same(selected.cats, plan.cats);
  if (id === 'groom') next.groomPets = same(selected.dogs + selected.cats, plan.dogs + plan.cats);
  return next;
}

/* ------------------------- calendar visit days ------------------------- */

const daysIn = (year: number, month: number) => new Date(year, month, 0).getDate();
const weekdayOf = (year: number, month: number, day: number) => new Date(year, month - 1, day).getDay();
const daysWhere = (year: number, month: number, pred: (dow: number, d: number) => boolean) =>
  Array.from({ length: daysIn(year, month) }, (_, i) => i + 1).filter((d) => pred(weekdayOf(year, month, d), d));

/** Weekly services let the household choose a preferred weekday. */
export type WeeklyServiceId = 'yard' | 'litter';
export const WEEKLY_SERVICES: WeeklyServiceId[] = ['yard', 'litter'];
export const isWeekly = (id: ServiceId): id is WeeklyServiceId => id === 'yard' || id === 'litter';

export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;
export const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
/** Weekday the demo schedule uses when the household has not chosen one. */
export const DEFAULT_WEEKDAY: Record<WeeklyServiceId, number> = { yard: 1, litter: 4 };

/** Weekdays visited by a weekly service: the preferred day first, then evenly spread extra days. */
function weeklyDows(id: WeeklyServiceId, o: number, preferred: number): number[] {
  const p = ((Math.floor(preferred) % 7) + 7) % 7;
  const more = id === 'yard' ? (o === 1 ? [] : o === 2 ? [3] : [2, 4]) : o <= 2 ? [] : [3];
  return [p, ...more.map((d) => (p + d) % 7)];
}

/**
 * Example visit days for a service option in a month (month is 1-12). A demonstration schedule:
 * the real first visit and window are chosen at checkout. The number of days equals visitsPerMonth.
 * Vet care is one exam every three months, shown only in the demo month (Dec 12).
 * `preferredDay` (0-6) moves weekly services (yard, litter) onto the household's chosen weekday.
 */
export function visitDays(id: BookableServiceId, option: number, year = 2026, month = 12, preferredDay?: number): number[] {
  const o = Math.max(0, Math.min(MAX_OPTION[id], Math.floor(option) || 0));
  if (o === 0) return [];
  if (id === 'vet') return scheduleDays(id, o, year, month);
  return scheduleDays(id, o, year, month, preferredDay).slice(0, Math.round(visitsPerMonth(id, o)));
}

/** Every matching day in the month, before the monthly visit count is applied. */
function scheduleDays(id: BookableServiceId, o: number, year: number, month: number, preferredDay?: number): number[] {
  if (id === 'vet') return month === 12 ? [12] : [];
  let days: number[] = [];
  const custom = preferredDay !== undefined && isWeekly(id);
  if (id === 'yard') {
    const dows = custom ? weeklyDows('yard', o, preferredDay!) : o === 1 ? [1] : o === 2 ? [1, 4] : [1, 3, 5];
    days = daysWhere(year, month, (w) => dows.includes(w));
  } else if (id === 'litter') {
    const dows = custom ? weeklyDows('litter', o, preferredDay!) : o <= 2 ? [4] : [2, 5];
    days = daysWhere(year, month, (w) => dows.includes(w));
    if (o === 1) days = days.filter((_, i) => i % 2 === 0);
  } else if (id === 'groom') {
    const sats = daysWhere(year, month, (w) => w === 6);
    days = o === 1 ? sats.slice(0, 1) : [sats[0], sats[2]].filter((d) => d !== undefined);
  } else {
    const weds = daysWhere(year, month, (w) => w === 3);
    days = weds.length >= 5 ? [weds[2], weds[4]] : weds.slice(-2);
  }
  return days;
}

/**
 * The first visit after `today` (callers pass the real date), looking at this month and the next.
 * Returns null when the service has no visit in that window.
 */
export function nextVisit(id: BookableServiceId, option: number, preferredDay?: number, today = { year: 2026, month: 11, day: 27 }) {
  const o = Math.max(0, Math.min(MAX_OPTION[id], Math.floor(option) || 0));
  if (o === 0) return null;
  for (let k = 0; k < 2; k++) {
    const month = ((today.month - 1 + k) % 12) + 1;
    const year = today.year + Math.floor((today.month - 1 + k) / 12);
    const day = scheduleDays(id, o, year, month, preferredDay).find((d) => k > 0 || d > today.day);
    if (day !== undefined) {
      const dow = new Date(year, month - 1, day).getDay();
      return { month, day, label: `${WEEKDAY_SHORT[dow]}, ${MONTH_ABBR[month - 1]} ${day}` };
    }
  }
  return null;
}
const MONTH_ABBR = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Labels for options 1..max of a service (option 0 is "off"). */
export function optionLabels(id: BookableServiceId): string[] {
  switch (id) {
    case 'yard':
      return ['1×/wk', '2×/wk', '3×/wk'];
    case 'litter':
      return ['Every 2 wks', '1×/wk', '2×/wk'];
    case 'groom':
      return ['1×/mo', '2×/mo'];
    case 'vet':
    case 'train':
      return ['Monthly'];
  }
}

/* ------------------------- plan builder shape ------------------------- */

/** Services whose price changes with the number of pets (extra dogs, extra cats, per-pet grooming). */
export const PER_PET_SERVICES: BookableServiceId[] = ['yard', 'litter', 'groom'];

/** Segment labels on the plan builder, option 0 ("Off") first. */
export const PLAN_LABELS: Record<BookableServiceId, string[]> = {
  yard: YARD_LABELS,
  litter: LITTER_LABELS,
  groom: GROOM_LABELS,
  vet: ['Off', 'On'],
  train: ['Off', 'On'],
};

/** True when a household with these pet counts has at least one pet the service is for. */
export const householdCanUse = (id: ServiceId, household: Household) =>
  SERVICE_SPECIES[id].some((sp) => (sp === 'dog' ? household.dogs : household.cats) > 0);

/**
 * Price of ONE extra visit or session booked outside the plan. Derived from the monthly demo prices, never invented:
 * the monthly price divided by the visits in that month. Grooming and a vet exam are priced per visit already.
 */
export function addOnPrice(id: BookableServiceId): number {
  switch (id) {
    case 'yard':
      return YARD_PRICES[1] / visitsPerMonth('yard', 1);
    case 'litter':
      return LITTER_PRICES[1] / visitsPerMonth('litter', 1);
    case 'groom':
      return GROOM_PER_SESSION;
    case 'vet':
      return VET_PRICE;
    case 'train':
      return TRAIN_PRICE / visitsPerMonth('train', 1);
  }
}
