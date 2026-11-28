import { DEFAULT_PLAN } from '../pricing';
import { DEMO_HOUSEHOLD } from './demo';
import { recommend } from './recommendations';
import { SERVICES } from './servicesContent';
import type { Pet } from './types';

const bella = DEMO_HOUSEHOLD.pets[0];
const milo = DEMO_HOUSEHOLD.pets[1];
const off = { ...DEFAULT_PLAN, yard: 0, litter: 0, groom: 0, vet: false, train: false };

describe('recommendations', () => {
  it('only suggests services the pet is eligible for', () => {
    const recs = recommend([bella, milo], off);
    expect(recs.filter((r) => r.petId === 'milo').every((r) => r.serviceId !== 'yard' && r.serviceId !== 'train')).toBe(true);
    expect(recs.filter((r) => r.petId === 'bella').every((r) => r.serviceId !== 'litter')).toBe(true);
  });
  it('explains why, using the pet’s name and age', () => {
    const train = recommend([bella], off).find((r) => r.serviceId === 'train');
    expect(train?.why).toContain('Bella is 9 months');
    expect(train?.why).toMatch(/training builds good habits early/);
  });
  it('lists ideas not in the plan first and flags the rest', () => {
    const plan = { ...off, yard: 1 };
    const recs = recommend([bella], plan);
    const yard = recs.find((r) => r.serviceId === 'yard');
    expect(yard?.inPlan).toBe(true);
    expect(recs[recs.length - 1].inPlan).toBe(true);
  });
  it('never repeats a service for the same pet', () => {
    const recs = recommend([bella, milo], off);
    const keys = recs.map((r) => `${r.petId}-${r.serviceId}`);
    expect(new Set(keys).size).toBe(keys.length);
  });
  it('vet reasons always mention independent licensed veterinarians', () => {
    const senior: Pet = { ...milo, id: 'old', name: 'Old', stage: 'senior' };
    const vet = recommend([senior], off).find((r) => r.serviceId === 'vet');
    expect(vet?.why).toMatch(/independent licensed veterinarian/);
  });
});

describe('services content', () => {
  it('has the five bookable services and a non-bookable farewell', () => {
    expect(SERVICES.filter((s) => s.bookable).map((s) => s.id)).toEqual(['yard', 'litter', 'groom', 'vet', 'train']);
    expect(SERVICES.find((s) => s.id === 'farewell')?.bookable).toBe(false);
  });
  it('each service has 4–6 visit steps and 3–4 FAQs', () => {
    for (const s of SERVICES) {
      expect(s.steps.length).toBeGreaterThanOrEqual(4);
      expect(s.steps.length).toBeLessThanOrEqual(6);
      expect(s.faqs.length).toBeGreaterThanOrEqual(3);
      expect(s.faqs.length).toBeLessThanOrEqual(4);
    }
  });
  it('contains no dollar amounts: prices only come from the pricing engine', () => {
    expect(JSON.stringify(SERVICES)).not.toMatch(/\$\d/);
  });
  it('never uses “partner vet” and always names independent licensed veterinarians for vet care', () => {
    const text = JSON.stringify(SERVICES).toLowerCase();
    expect(text).not.toContain('partner vet');
    expect(text).toContain('independent licensed veterinarian');
    expect(SERVICES.filter((s) => s.id === 'vet' || s.id === 'farewell').every((s) => s.vetNote)).toBe(true);
  });
  it('makes no refund or guarantee promises', () => {
    expect(JSON.stringify(SERVICES).toLowerCase()).not.toMatch(/guarantee|refund|money-back|discount/);
  });
});
