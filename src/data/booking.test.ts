import { BOOK_TILES, bookVisit, eligiblePros, quoteBooking, resetBooking, serviceForTile, slotsFor, tileLine, usd } from './booking';
import { isProVerified, checksFor, proInitials, proSummary, resetPros, visitCount, CHECK_ORDER } from './pros';
import { resetRecords } from './petRecords';
import { resetSchedule, scheduleStore, customerVisits } from './schedule';
import { DEFAULT_PLAN, GROOM_PER_SESSION } from '../pricing';
import { addOnPrice } from '../pricing/services';
import { TODAY_MONTH } from './today';

const pets = { dogs: 1, cats: 1 };
beforeEach(() => { resetSchedule(); resetBooking(); resetPros(); resetRecords(); });

describe('tiles', () => {
  it('maps scoop to yard for dogs and litter for cats; training is dogs only', () => {
    expect(serviceForTile('scoop', 'dog')).toBe('yard');
    expect(serviceForTile('scoop', 'cat')).toBe('litter');
    expect(serviceForTile('train', 'cat')).toBeNull();
    expect(BOOK_TILES.map((t) => t.label)).toEqual(['Scoop', 'Groom', 'Vet', 'Train']);
  });
});

describe('slots', () => {
  it('only offers verified Pros who cover the ZIP and do the service', () => {
    const ids = eligiblePros('groom', '78704').map((p) => p.id);
    expect(ids).toEqual(['groomer-g02']);
    expect(ids).not.toContain('pro-c11'); // does not groom
    expect(eligiblePros('vet', '78704').map((p) => p.id)).toEqual(['vet-v03']); // V-05 is not verified yet
    for (const s of slotsFor('groom', '78704')) expect(isProVerified(s.proId)).toBe(true);
  });
  it('never double-books a Pro and offers nothing outside coverage', () => {
    const first = slotsFor('groom', '78704')[0];
    bookVisit({ household: 'rivera', petId: 'bella', service: 'groom', slot: first, quote: quoteBooking(DEFAULT_PLAN, 'groom', 'rivera', pets) });
    const again = slotsFor('groom', '78704').filter((s) => s.id === first.id);
    for (const s of again) expect(s.proId).not.toBe(first.proId);
    expect(slotsFor('groom', '99999')).toEqual([]);
  });
});

describe('included or add-on', () => {
  it('uses an included groom first, then charges the add-on price once they are used up', () => {
    const month = (n: number) => Array.from({ length: n }, (_, i) => ({ ...scheduleStore.get().visits[0], id: `g${i}`, service: 'groom' as const, household: 'rivera' as const, date: { m: TODAY_MONTH, d: 20 }, booking: undefined }));
    const q1 = quoteBooking(DEFAULT_PLAN, 'groom', 'rivera', pets, month(1));
    expect(q1).toMatchObject({ uses: 'included', price: 0, remaining: 1, line: 'Uses 1 included groom' });
    const q2 = quoteBooking(DEFAULT_PLAN, 'groom', 'rivera', pets, month(2));
    expect(q2).toMatchObject({ uses: 'addon', price: GROOM_PER_SESSION });
    expect(tileLine('groom', 'groom', DEFAULT_PLAN, 'rivera', pets, month(1))).toBe('1 groom included');
  });
  it('charges the demo price when the plan has none', () => {
    const q = quoteBooking({ ...DEFAULT_PLAN, groom: 0 }, 'groom', 'rivera', pets);
    expect(q).toMatchObject({ uses: 'addon', price: GROOM_PER_SESSION });
    expect(tileLine('groom', 'groom', { ...DEFAULT_PLAN, groom: 0 }, 'rivera', pets)).toBe(`from ${usd(GROOM_PER_SESSION)} · demo`);
  });
  it('derives add-on prices from the monthly demo prices', () => {
    expect(addOnPrice('yard')).toBeCloseTo(19.75);
    expect(usd(19.75)).toBe('$19.75');
    expect(usd(69)).toBe('$69');
  });
});

describe('booking', () => {
  it('adds the visit to the schedule and the customer list, with payment pending', () => {
    const slot = slotsFor('groom', '78704')[0];
    const v = bookVisit({ household: 'rivera', petId: 'bella', service: 'groom', slot, quote: quoteBooking({ ...DEFAULT_PLAN, groom: 0 }, 'groom', 'rivera', pets) });
    expect(v.booking?.payment).toBe('pending');
    expect(scheduleStore.get().visits.some((x) => x.id === v.id)).toBe(true);
    const all = customerVisits('rivera');
    expect([...all.today, ...all.upcoming].some((x) => x.id === v.id)).toBe(true);
  });
});

describe('Pro checks', () => {
  it('lists five checks with a date for every passed one', () => {
    for (const id of ['pro-a07', 'trainer-t01', 'vet-v03']) {
      const c = checksFor(id);
      expect(c.map((x) => x.id)).toEqual(CHECK_ORDER);
      expect(c.every((x) => x.state === 'passed' && !!x.on)).toBe(true);
    }
  });
  it('does not verify a Pro whose checks are pending', () => {
    expect(isProVerified('vet-v05')).toBe(false);
    expect(proSummary('vet-v05')?.verified).toBe(false);
  });
  it('shows initials and a visit count from the schedule', () => {
    expect(proInitials('pro-a07')).toBe('A7');
    expect(proInitials('vet-v03')).toBe('V3');
    expect(visitCount('pro-a07')).toBeGreaterThan(26 * 12);
  });
});
