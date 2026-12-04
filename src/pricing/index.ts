/** Single pricing engine. All values are DEMONSTRATION pricing. */
export const DEMO_PRICING_NOTE =
  'Demonstration pricing. Final rates and terms are set in the service agreement.';

export const MAX_PETS_PER_SPECIES = 4;

export const YARD_PRICES = [0, 79, 139, 189] as const; // off, 1x, 2x, 3x per week
export const LITTER_PRICES = [0, 45, 69, 119] as const; // off, every 2 wks, 1x, 2x per week
export const EXTRA_DOG = 12;
export const EXTRA_CAT = 10;
export const GROOM_PER_SESSION = 69;
export const VET_PRICE = 49;
export const TRAIN_PRICE = 119;

export type PlanInput = {
  dogs: number;
  cats: number;
  /** 0 off, 1..3 visits per week */
  yard: number;
  /** 0 off, 1 every 2 weeks, 2 weekly, 3 twice weekly */
  litter: number;
  /** 0 off, 1..2 sessions per month, per eligible pet */
  groom: number;
  vet: boolean | number;
  train: boolean | number;
  /**
   * Optional per-service pet assignment (how many of the household's eligible pets use the service).
   * Omitted means all of them. Same rates as always: extra dogs/cats and per-pet grooming.
   */
  yardDogs?: number;
  litterCats?: number;
  groomPets?: number;
  /** Preferred weekday (0 = Sunday .. 6 = Saturday) for weekly services. Scheduling only: never affects price. */
  preferredDays?: Partial<Record<'yard' | 'litter', number>>;
};

export type PlanLine = { key: string; name: string; detail: string; amount: number };
export type PlanQuote = { lines: PlanLine[]; total: number; serviceCount: number };

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.floor(v) || 0));

export const YARD_LABELS = ['Off', '1×/wk', '2×/wk', '3×/wk'];
export const LITTER_LABELS = ['Off', '2 wks', '1×/wk', '2×/wk'];
export const GROOM_LABELS = ['Off', '1×/mo', '2×/mo'];

export function quotePlan(input: PlanInput): PlanQuote {
  const dogs = clamp(input.dogs, 0, MAX_PETS_PER_SPECIES);
  const cats = clamp(input.cats, 0, MAX_PETS_PER_SPECIES);
  const pets = dogs + cats;
  const lines: PlanLine[] = [];
  let serviceCount = 0;

  const yardDogs = input.yardDogs === undefined ? dogs : clamp(input.yardDogs, 0, dogs);
  const yard = yardDogs > 0 ? clamp(input.yard, 0, 3) : 0;
  if (yard > 0) {
    serviceCount++;
    lines.push({
      key: 'yard',
      name: 'Yard waste removal',
      detail: ['', '1 a week', '2 a week', '3 a week'][yard],
      amount: YARD_PRICES[yard],
    });
    if (yardDogs > 1) {
      lines.push({
        key: 'extraDogs',
        name: 'Additional dogs',
        detail: `${yardDogs - 1} × $${EXTRA_DOG}`,
        amount: (yardDogs - 1) * EXTRA_DOG,
      });
    }
  }

  const litterCats = input.litterCats === undefined ? cats : clamp(input.litterCats, 0, cats);
  const litter = litterCats > 0 ? clamp(input.litter, 0, 3) : 0;
  if (litter > 0) {
    serviceCount++;
    lines.push({
      key: 'litter',
      name: 'Litter box care',
      detail: ['', 'Every 2 weeks', '1 a week', '2 a week'][litter],
      amount: LITTER_PRICES[litter],
    });
    if (litterCats > 1) {
      lines.push({
        key: 'extraCats',
        name: 'Additional cats / boxes',
        detail: `${litterCats - 1} × $${EXTRA_CAT}`,
        amount: (litterCats - 1) * EXTRA_CAT,
      });
    }
  }

  const groomPets = input.groomPets === undefined ? pets : clamp(input.groomPets, 0, pets);
  const groom = groomPets > 0 ? clamp(input.groom, 0, 2) : 0;
  if (groom > 0) {
    serviceCount++;
    lines.push({
      key: 'groom',
      name: 'Grooming at home',
      detail: `${groomPets} ${groomPets === 1 ? 'pet' : 'pets'} × ${groom} ${groom === 1 ? 'session' : 'sessions'} × $${GROOM_PER_SESSION}`,
      amount: groomPets * groom * GROOM_PER_SESSION,
    });
  }

  if (pets > 0 && input.vet) {
    serviceCount++;
    lines.push({ key: 'vet', name: 'Home vet care', detail: 'Monthly', amount: VET_PRICE });
  }

  if (dogs > 0 && input.train) {
    serviceCount++;
    lines.push({ key: 'train', name: 'Training', detail: 'Monthly · 2 sessions', amount: TRAIN_PRICE });
  }

  return { lines, total: lines.reduce((a, l) => a + l.amount, 0), serviceCount };
}

/** Default demo plan: 1 dog, 1 cat, yard 1×/wk, litter 1×/wk, grooming 1×/mo, vet, training = $454. */
export const DEFAULT_PLAN: PlanInput = {
  dogs: 1, cats: 1, yard: 1, litter: 2, groom: 1, vet: true, train: true,
};
export const DEFAULT_PLAN_TOTAL = 454;
