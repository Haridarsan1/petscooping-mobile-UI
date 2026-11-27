import { quotePlan, DEFAULT_PLAN, DEFAULT_PLAN_TOTAL } from './index';

const base = { dogs: 1, cats: 1, yard: 0, litter: 0, groom: 0, vet: false, train: false };

describe('pricing engine', () => {
  it('default demo plan totals $454', () => {
    const q = quotePlan(DEFAULT_PLAN);
    expect(q.total).toBe(DEFAULT_PLAN_TOTAL);
    expect(q.total).toBe(454);
    expect(q.serviceCount).toBe(5);
  });
  it('yard tiers', () => {
    expect(quotePlan({ ...base, yard: 1 }).total).toBe(79);
    expect(quotePlan({ ...base, yard: 2 }).total).toBe(139);
    expect(quotePlan({ ...base, yard: 3 }).total).toBe(189);
  });
  it('litter tiers', () => {
    expect(quotePlan({ ...base, litter: 1 }).total).toBe(45);
    expect(quotePlan({ ...base, litter: 2 }).total).toBe(69);
    expect(quotePlan({ ...base, litter: 3 }).total).toBe(119);
  });
  it('extra dogs add $12 each, extra cats $10 each', () => {
    expect(quotePlan({ ...base, dogs: 3, yard: 1 }).total).toBe(79 + 24);
    expect(quotePlan({ ...base, cats: 3, litter: 2 }).total).toBe(69 + 20);
  });
  it('grooming = eligible pets × sessions × $69', () => {
    expect(quotePlan({ ...base, groom: 1 }).total).toBe(138);
    expect(quotePlan({ ...base, dogs: 2, cats: 1, groom: 2 }).total).toBe(3 * 2 * 69);
  });
  it('species-restricted services are ignored without the species', () => {
    expect(quotePlan({ ...base, dogs: 0, yard: 3, train: true }).total).toBe(0);
    expect(quotePlan({ ...base, cats: 0, litter: 3 }).total).toBe(0);
  });
  it('no pets means no cost', () => {
    expect(quotePlan({ ...base, dogs: 0, cats: 0, groom: 2, vet: true }).total).toBe(0);
  });
  it('clamps counts to 0..4', () => {
    expect(quotePlan({ ...base, dogs: 99, cats: 0, yard: 1 }).total).toBe(79 + 3 * 12);
  });
  it('vet $49 and training $119', () => {
    expect(quotePlan({ ...base, vet: true }).total).toBe(49);
    expect(quotePlan({ ...base, train: true }).total).toBe(119);
  });
});
