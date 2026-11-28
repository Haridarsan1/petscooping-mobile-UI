import { DEFAULT_PLAN, DEFAULT_PLAN_TOTAL, EXTRA_CAT, EXTRA_DOG, GROOM_PER_SESSION, LITTER_PRICES, TRAIN_PRICE, VET_PRICE, YARD_PRICES, quotePlan } from './index';
import { buildPlanFromAnswers, QuizAnswers } from './quiz';

const base: QuizAnswers = { pets: 'both', frequency: 'weekly', grooming: 1, extras: 'both' };

describe('find my plan', () => {
  it('the default answers rebuild the $454 demo plan', () => {
    const plan = buildPlanFromAnswers(base);
    expect(plan).toEqual(DEFAULT_PLAN);
    expect(quotePlan(plan).total).toBe(DEFAULT_PLAN_TOTAL);
  });
  it('a dog-only home never gets litter care; a cat-only home never gets yard care or training', () => {
    const dog = quotePlan(buildPlanFromAnswers({ ...base, pets: 'dog' }));
    expect(dog.lines.some((l) => l.key === 'litter')).toBe(false);
    const cat = quotePlan(buildPlanFromAnswers({ ...base, pets: 'cat' }));
    expect(cat.lines.some((l) => l.key === 'yard' || l.key === 'train')).toBe(false);
    expect(cat.total).toBe(LITTER_PRICES[2] + GROOM_PER_SESSION + VET_PRICE);
  });
  it('prices frequency answers from the engine', () => {
    expect(quotePlan(buildPlanFromAnswers({ pets: 'dog', frequency: 'light', grooming: 0, extras: 'none' })).total).toBe(YARD_PRICES[1]);
    expect(quotePlan(buildPlanFromAnswers({ pets: 'dog', frequency: 'often', grooming: 0, extras: 'none' })).total).toBe(YARD_PRICES[2]);
    expect(quotePlan(buildPlanFromAnswers({ pets: 'cat', frequency: 'light', grooming: 0, extras: 'none' })).total).toBe(LITTER_PRICES[1]);
  });
  it('charges extra pets for a multi-pet household', () => {
    const q = quotePlan(buildPlanFromAnswers({ pets: 'many', frequency: 'weekly', grooming: 0, extras: 'none' }));
    expect(q.total).toBe(YARD_PRICES[1] + EXTRA_DOG + LITTER_PRICES[2] + EXTRA_CAT);
  });
  it('adds extras at their listed prices', () => {
    const t = (extras: QuizAnswers['extras']) => quotePlan(buildPlanFromAnswers({ pets: 'dog', frequency: 'light', grooming: 0, extras })).total;
    expect(t('train') - t('none')).toBe(TRAIN_PRICE);
    expect(t('vet') - t('none')).toBe(VET_PRICE);
    expect(t('both') - t('none')).toBe(TRAIN_PRICE + VET_PRICE);
  });
  it('grooming scales with sessions and pets', () => {
    const t = (g: 0 | 1 | 2) => quotePlan(buildPlanFromAnswers({ pets: 'both', frequency: 'light', grooming: g, extras: 'none' })).total;
    expect(t(2) - t(0)).toBe(2 * 2 * GROOM_PER_SESSION);
  });
});
