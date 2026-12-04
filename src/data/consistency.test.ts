import { ACCOUNTS, HOUSEHOLD_OWNER, HOUSEHOLD_PETS } from './accounts';
import { ISSUES_QUEUE } from './adminContent';
import { DEMO_ADDRESSES, DEMO_HOUSEHOLDS, DEMO_PROFILES, DEMO_ZIPS } from './demo';
import { DIRECTORY, directoryFor } from './households';
import { PRO_PROFILE, ROUTE_STOPS } from './proContent';
import { SEED_MEMBERS, profileStore } from './profileStore';
import { WEIGHT_HISTORY } from './petFacts';
import { getVisit, seedVisits, serviceName } from './schedule';
import { STAFF, staffLabel } from './staff';
import { LEE_PLAN } from './planStore';
import { DEFAULT_PLAN, quotePlan } from '../pricing';

describe('one source for names, IDs, addresses, pet facts, prices and times', () => {
  it('account households match the directory: pets, species, stage, breed, owner', () => {
    for (const key of ['rivera', 'lee'] as const) {
      const dir = directoryFor(key)!;
      const demo = DEMO_HOUSEHOLDS[key];
      expect(dir.pets.map((p) => [p.id, p.name, p.species, p.stage, p.breed, p.image])).toEqual(demo.pets.map((p) => [p.id, p.name, p.species, p.stage, p.breed, p.image]));
      expect(HOUSEHOLD_PETS[key]).toEqual(dir.pets.map((p) => p.id));
      expect(dir.accountOwner).toBe(`${demo.owner.firstName} ${demo.owner.lastName}`);
      expect(HOUSEHOLD_OWNER[key]).toBe(demo.owner.firstName);
      expect(SEED_MEMBERS[key][0].name).toBe(dir.accountOwner);
      expect(SEED_MEMBERS[key][0].email).toBe(demo.owner.email);
    }
  });
  it('every demo account email and name agrees with its household', () => {
    for (const a of ACCOUNTS.filter((x) => x.householdId)) {
      const dir = directoryFor(a.householdId!)!;
      expect(a.name.split(' ')[1]).toBe(dir.surname);
      expect(SEED_MEMBERS[a.householdId!].some((m) => m.email === a.email)).toBe(true);
    }
  });
  it('addresses and ZIPs match across the directory, profile and coverage', () => {
    for (const key of ['rivera', 'lee'] as const) {
      const dir = directoryFor(key)!;
      const prof = profileStore.get().info[key].address;
      expect(`${prof.line1}, ${prof.line2.replace(/ \d{5}$/, '')}`).toBe(dir.address);
      expect(prof.line2.endsWith(dir.zip)).toBe(true);
      expect(DEMO_ADDRESSES.some((a) => a.line1 === prof.line1)).toBe(true);
    }
    for (const d of DIRECTORY) expect(DEMO_ZIPS[d.zip]).toBe('Austin, TX');
  });
  it('plans: Rivera is the $454 default and Lee’s seed uses the same engine', () => {
    expect(directoryFor('rivera')!.plan).toEqual(DEFAULT_PLAN);
    expect(quotePlan(DEFAULT_PLAN).total).toBe(454);
    expect(directoryFor('lee')!.plan).toEqual(LEE_PLAN);
  });
  it('the route stops and the schedule agree on time, service, pet and household', () => {
    for (const stop of ROUTE_STOPS) {
      const v = getVisit(stop.id)!;
      expect(v).toBeDefined();
      expect(v.time).toBe(stop.time);
      expect(stop.service.startsWith(serviceName(v.service).split(' ')[0])).toBe(true);
      expect(directoryFor(v.household)!.surname).toBe(stop.household);
      expect(stop.who.startsWith(v.who.replace(' household · 3 dogs', ' household').replace(' household · 2 cats', ' household'))).toBe(true);
    }
  });
  it('every visit names a pet or household that exists, and a Pro that exists', () => {
    for (const v of seedVisits()) {
      const dir = directoryFor(v.household)!;
      expect(v.who).toContain(dir.surname);
      if (v.petId) expect(dir.pets.some((p) => p.id === v.petId)).toBe(true);
      expect(STAFF.some((s) => s.id === v.proId)).toBe(true);
    }
  });
  it('pet profiles, weight history and the profile subtitle tell the same story', () => {
    for (const key of ['rivera', 'lee'] as const) {
      for (const p of DEMO_HOUSEHOLDS[key].pets) {
        const prof = DEMO_PROFILES[p.id];
        expect(prof).toBeDefined();
        const last = WEIGHT_HISTORY[p.id].at(-1)!.lbs;
        if (p.weightLbs) expect(last).toBe(p.weightLbs);
        if (prof.subtitle.includes('lbs')) expect(prof.subtitle).toContain(`${last} lbs`);
      }
    }
  });
  it('issues name households that exist; staff labels agree across files', () => {
    for (const i of ISSUES_QUEUE) expect(DIRECTORY.some((d) => i.body.includes(d.surname))).toBe(true);
    expect(PRO_PROFILE.id).toBe(staffLabel('pro-a07'));
    expect(ACCOUNTS.filter((a) => a.app !== 'customer').map((a) => a.name)).toEqual(expect.arrayContaining(['Pro A-07', 'Trainer T-01', 'Independent vet V-03']));
    expect(staffLabel('trainer-t01')).toBe('Trainer T-01');
    expect(staffLabel('vet-v03')).toBe('Independent vet V-03');
  });
  it('no invented staff names anywhere in the staff directory', () => {
    for (const s of STAFF) expect(s.label).toMatch(/^(Pro [A-Z]-\d\d|Groomer G-\d\d|Trainer T-\d\d|Independent vet V-\d\d)$/);
  });
});
