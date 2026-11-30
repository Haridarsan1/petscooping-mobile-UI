import {
  DEFAULT_PLAN,
  DEFAULT_PLAN_TOTAL,
  EXTRA_CAT,
  EXTRA_DOG,
  GROOM_PER_SESSION,
  LITTER_PRICES,
  TRAIN_PRICE,
  VET_PRICE,
  YARD_PRICES,
  quotePlan,
} from './index';
import {
  BOOKABLE,
  SERVICE_SPECIES,
  fromPrice,
  isBookable,
  isEligible,
  isInPlan,
  matchesPreset,
  presetInput,
  priceFor,
  quotePreset,
  serviceAmount,
  visitsPerMonth,
  withOption,
  applyService,
  visitDays,
  optionLabels,
  MAX_OPTION,
  nextVisit,
  WEEKDAYS,
} from './services';

describe('fromPrice', () => {
  it('reads the cheapest option from the engine constants', () => {
    expect(fromPrice('yard')).toBe(YARD_PRICES[1]);
    expect(fromPrice('litter')).toBe(LITTER_PRICES[1]);
    expect(fromPrice('groom')).toBe(GROOM_PER_SESSION);
    expect(fromPrice('vet')).toBe(VET_PRICE);
    expect(fromPrice('train')).toBe(TRAIN_PRICE);
  });
  it('equals the engine total for one pet on the lowest option', () => {
    expect(priceFor('yard', 1, { dogs: 1, cats: 0 })).toBe(fromPrice('yard'));
    expect(priceFor('litter', 1, { dogs: 0, cats: 1 })).toBe(fromPrice('litter'));
    expect(priceFor('groom', 1, { dogs: 1, cats: 0 })).toBe(fromPrice('groom'));
    expect(priceFor('vet', 1, { dogs: 0, cats: 1 })).toBe(fromPrice('vet'));
    expect(priceFor('train', 1, { dogs: 1, cats: 0 })).toBe(fromPrice('train'));
  });
  it('farewell is not bookable and has no price', () => {
    expect(isBookable('farewell')).toBe(false);
    expect(BOOKABLE).not.toContain('farewell');
  });
});

describe('species eligibility', () => {
  it('yard and training are dogs only, litter is cats only, grooming and vet are both', () => {
    expect(SERVICE_SPECIES.yard).toEqual(['dog']);
    expect(SERVICE_SPECIES.train).toEqual(['dog']);
    expect(SERVICE_SPECIES.litter).toEqual(['cat']);
    expect(isEligible('groom', 'dog') && isEligible('groom', 'cat')).toBe(true);
    expect(isEligible('vet', 'dog') && isEligible('vet', 'cat')).toBe(true);
    expect(isEligible('yard', 'cat')).toBe(false);
  });
  it('the engine ignores ineligible services', () => {
    const cats = { dogs: 0, cats: 2, yard: 3, litter: 0, groom: 0, vet: false, train: true };
    expect(quotePlan(cats).total).toBe(0);
    expect(isInPlan(cats, 'yard')).toBe(false);
    expect(isInPlan(cats, 'train')).toBe(false);
  });
});

describe('visitsPerMonth', () => {
  it('maps options to visits in a 4-week month', () => {
    expect(visitsPerMonth('yard', 0)).toBe(0);
    expect(visitsPerMonth('yard', 1)).toBe(4);
    expect(visitsPerMonth('yard', 3)).toBe(12);
    expect(visitsPerMonth('litter', 1)).toBe(2);
    expect(visitsPerMonth('litter', 2)).toBe(4);
    expect(visitsPerMonth('litter', 3)).toBe(8);
    expect(visitsPerMonth('groom', 2)).toBe(2);
    expect(visitsPerMonth('train', 1)).toBe(2);
    expect(visitsPerMonth('vet', 1)).toBeCloseTo(1 / 3);
  });
  it('clamps out-of-range options', () => {
    expect(visitsPerMonth('yard', 99)).toBe(12);
    expect(visitsPerMonth('yard', -2)).toBe(0);
  });
});

describe('presets', () => {
  const households = [
    { dogs: 1, cats: 1 }, { dogs: 1, cats: 0 }, { dogs: 0, cats: 1 }, { dogs: 3, cats: 2 }, { dogs: 0, cats: 0 },
  ];
  it('every preset equals quotePlan of its own input', () => {
    for (const h of households) {
      for (const id of ['essentials', 'busy', 'wholelife'] as const) {
        expect(quotePreset(id, h)).toEqual(quotePlan(presetInput(id, h)));
      }
    }
  });
  it('Whole-life care for 1 dog and 1 cat is the $454 default demo plan', () => {
    expect(quotePreset('wholelife', { dogs: 1, cats: 1 }).total).toBe(DEFAULT_PLAN_TOTAL);
    expect(quotePreset('wholelife', { dogs: 1, cats: 1 }).total).toBe(quotePlan(DEFAULT_PLAN).total);
    expect(quotePlan(DEFAULT_PLAN).total).toBe(454);
  });
  it('builds up from essentials, adding only existing prices', () => {
    const h = { dogs: 1, cats: 1 };
    const e = quotePreset('essentials', h).total;
    const b = quotePreset('busy', h).total;
    const w = quotePreset('wholelife', h).total;
    expect(e).toBe(YARD_PRICES[1] + LITTER_PRICES[2]);
    expect(b - e).toBe(2 * GROOM_PER_SESSION);
    expect(w - b).toBe(VET_PRICE + TRAIN_PRICE);
  });
  it('is species-aware: no yard or training for a cat-only home', () => {
    const q = quotePreset('wholelife', { dogs: 0, cats: 1 });
    expect(q.lines.map((l) => l.key)).toEqual(['litter', 'groom', 'vet']);
    expect(q.total).toBe(LITTER_PRICES[2] + GROOM_PER_SESSION + VET_PRICE);
  });
  it('charges extra pets using the engine rates', () => {
    const q = quotePreset('essentials', { dogs: 3, cats: 2 });
    expect(q.total).toBe(YARD_PRICES[1] + 2 * EXTRA_DOG + LITTER_PRICES[2] + EXTRA_CAT);
  });
  it('detects which preset a plan matches', () => {
    expect(matchesPreset(DEFAULT_PLAN, 'wholelife')).toBe(true);
    expect(matchesPreset(DEFAULT_PLAN, 'busy')).toBe(false);
  });
});

describe('plan helpers', () => {
  it('serviceAmount includes the extra-pet line', () => {
    const plan = { dogs: 3, cats: 0, yard: 1, litter: 0, groom: 0, vet: false, train: false };
    expect(serviceAmount(plan, 'yard')).toBe(YARD_PRICES[1] + 2 * EXTRA_DOG);
  });
  it('withOption changes one service and keeps the rest', () => {
    const next = withOption(DEFAULT_PLAN, 'yard', 3);
    expect(quotePlan(next).total).toBe(DEFAULT_PLAN_TOTAL - YARD_PRICES[1] + YARD_PRICES[3]);
    expect(withOption(DEFAULT_PLAN, 'vet', 0).vet).toBe(false);
  });
});

describe('per-pet assignment in the engine', () => {
  it('leaves the default plan at $454 when nothing is assigned', () => {
    expect(quotePlan(DEFAULT_PLAN).total).toBe(DEFAULT_PLAN_TOTAL);
    expect(quotePlan({ ...DEFAULT_PLAN, yardDogs: 1, litterCats: 1, groomPets: 2 }).total).toBe(DEFAULT_PLAN_TOTAL);
  });
  it('charges extra dogs only for dogs assigned to yard care', () => {
    const base = { dogs: 3, cats: 0, yard: 1, litter: 0, groom: 0, vet: false, train: false };
    expect(quotePlan(base).total).toBe(YARD_PRICES[1] + 2 * EXTRA_DOG);
    expect(quotePlan({ ...base, yardDogs: 2 }).total).toBe(YARD_PRICES[1] + EXTRA_DOG);
    expect(quotePlan({ ...base, yardDogs: 0 }).total).toBe(0);
  });
  it('charges grooming only for assigned pets', () => {
    const base = { dogs: 1, cats: 1, yard: 0, litter: 0, groom: 1, vet: false, train: false };
    expect(quotePlan(base).total).toBe(2 * GROOM_PER_SESSION);
    expect(quotePlan({ ...base, groomPets: 1 }).total).toBe(GROOM_PER_SESSION);
  });
  it('clamps assignment to the household', () => {
    const base = { dogs: 1, cats: 0, yard: 1, litter: 0, groom: 0, vet: false, train: false };
    expect(quotePlan({ ...base, yardDogs: 9 }).total).toBe(YARD_PRICES[1]);
  });
});

describe('applyService', () => {
  it('adds a service and keeps the rest', () => {
    const off = { ...DEFAULT_PLAN, yard: 0 };
    const next = applyService(off, 'yard', 2, { dogs: 1, cats: 0 });
    expect(quotePlan(next).total).toBe(DEFAULT_PLAN_TOTAL - YARD_PRICES[1] + YARD_PRICES[2]);
    expect(next.yardDogs).toBeUndefined();
  });
  it('stores an assignment only when it is a subset', () => {
    const plan = { ...DEFAULT_PLAN, dogs: 3, yard: 0 };
    expect(applyService(plan, 'yard', 1, { dogs: 2, cats: 0 }).yardDogs).toBe(2);
    expect(applyService(plan, 'yard', 1, { dogs: 3, cats: 0 }).yardDogs).toBeUndefined();
  });
  it('removing a service clears its assignment', () => {
    const plan = { ...DEFAULT_PLAN, dogs: 3, yard: 1, yardDogs: 2 };
    const next = applyService(plan, 'yard', 0, { dogs: 2, cats: 0 });
    expect(next.yard).toBe(0);
    expect(next.yardDogs).toBeUndefined();
  });
});

describe('visitDays', () => {
  it('returns as many days as visitsPerMonth for scheduled services', () => {
    for (const id of ['yard', 'litter', 'groom', 'train'] as const) {
      for (let o = 1; o <= MAX_OPTION[id]; o++) expect(visitDays(id, o)).toHaveLength(Math.round(visitsPerMonth(id, o)));
    }
  });
  it('is sorted, in range and empty when off', () => {
    const d = visitDays('yard', 3);
    expect([...d].sort((a, b) => a - b)).toEqual(d);
    expect(d.every((x) => x >= 1 && x <= 31)).toBe(true);
    expect(visitDays('yard', 0)).toEqual([]);
  });
  it('matches demo dates: weekly yard on Mondays, groom first Saturday, vet on Dec 12', () => {
    expect(visitDays('yard', 1)).toEqual([7, 14, 21, 28]);
    expect(visitDays('groom', 1)).toEqual([5]);
    expect(visitDays('vet', 1)).toEqual([12]);
    expect(visitDays('vet', 1, 2026, 11)).toEqual([]);
  });
  it('has a label for each option', () => {
    for (const id of ['yard', 'litter', 'groom', 'vet', 'train'] as const) expect(optionLabels(id)).toHaveLength(MAX_OPTION[id]);
  });
});

describe('preferred weekday', () => {
  const dow = (d: number) => new Date(2026, 11, d).getDay();
  it('puts weekly visits on the chosen weekday and keeps the visit count', () => {
    for (let p = 0; p < 7; p++) {
      expect(visitDays('yard', 1, 2026, 12, p).every((d) => dow(d) === p)).toBe(true);
      expect(visitDays('yard', 1, 2026, 12, p)).toHaveLength(4);
      expect(visitDays('yard', 3, 2026, 12, p)).toHaveLength(12);
      expect(visitDays('litter', 2, 2026, 12, p).every((d) => dow(d) === p)).toBe(true);
      expect(visitDays('litter', 3, 2026, 12, p)).toHaveLength(8);
      expect(visitDays('litter', 1, 2026, 12, p)).toHaveLength(2);
    }
  });
  it('never changes the default schedule or non-weekly services', () => {
    expect(visitDays('yard', 1)).toEqual(visitDays('yard', 1, 2026, 12, undefined));
    expect(visitDays('groom', 1, 2026, 12, 2)).toEqual(visitDays('groom', 1));
    expect(visitDays('vet', 1, 2026, 12, 2)).toEqual([12]);
  });
  it('does not touch the price', () => {
    const base = { dogs: 1, cats: 1, yard: 1, litter: 2, groom: 1, vet: true, train: true } as const;
    expect(quotePlan({ ...base, preferredDays: { yard: 5, litter: 0 } }).total).toBe(quotePlan(base).total);
  });
  it('finds the next visit from the demo date', () => {
    expect(nextVisit('litter', 2)?.label).toBe('Thu, Dec 3');
    expect(nextVisit('yard', 1, 5)?.label).toBe('Fri, Dec 4');
    expect(nextVisit('yard', 1, 1)?.label).toBe('Mon, Nov 30');
    expect(nextVisit('yard', 0)).toBeNull();
    const tue = nextVisit('litter', 2, 2)!;
    expect(WEEKDAYS[new Date(2026, tue.month - 1, tue.day).getDay()]).toBe('Tuesday');
  });
});
