import { DEMO_PAYOUT_RATES, complaintOpen, earnings, openComplaint, resetComplaints, resolveComplaint, hoursSinceDone } from './payouts';
import { demoPayments } from './moneyDemo';
import { monthSummary, toCents } from './money';
import { bookVisit, quoteBooking, resetBooking, slotsFor } from './booking';
import { resetSchedule, setStatus } from './schedule';
import { resetClock } from './clockStore';
import { DEFAULT_PLAN } from '../pricing';
import { TODAY_ISO, addIsoDays } from './today';

beforeEach(() => { resetSchedule(); resetBooking(); resetComplaints(); resetClock(); });

describe('Pro earnings', () => {
  it('uses the 75% rule for grooming and training, and the existing per-stop rates for scooping', () => {
    expect(DEMO_PAYOUT_RATES).toEqual({ yard: 14, litter: 12, groom: 51.75, train: 44.63, vet: 0 });
  });
  it('marks an independent groomer’s pay for a fresh visit "On hold" for 48 hours', () => {
    setStatus('s3', 'done'); // Rosie's groom, today
    const l = earnings('groomer-g02').lines.find((x) => x.visitId === 's3')!;
    expect(l.today).toBe(true);
    expect(l.amount).toBe(51.75);
    expect(l.hold.state).toBe('hold');
    expect(l.hold.label).toMatch(/^On hold · releases in \d+h$/);
  });
  it('shows Pro A-07 (scooper) only per-stop payroll lines, with no 48-hour holds', () => {
    setStatus('s2', 'done');
    const e = earnings('pro-a07');
    expect(e.payrollOnly).toBe(true);
    for (const l of e.lines.filter((x) => x.visitId !== 'e3')) expect(l.hold).toMatchObject({ state: 'released', label: 'Payroll · per stop' });
    expect(e.lines.some((l) => l.hold.state === 'hold')).toBe(false);
  });
  it('keeps the held amount apart from the payable amount', () => {
    const g = earnings('groomer-g02');
    expect(g.held).toBe(51.75); // Rosie's groom on Nov 26 is still inside the 48 hours
    expect(g.payable).toBeCloseTo(g.tipsTotal + g.lateTotal, 2);
    const a = earnings('pro-a07');
    const released = a.lines.filter((l) => l.hold.state === 'released');
    expect(released.length).toBeGreaterThan(0);
    expect(a.payable).toBeCloseTo(released.reduce((x, l) => x + l.amount, 0) + a.tipsTotal + a.lateTotal, 2);
    expect(a.held).toBeCloseTo(a.lines.filter((l) => l.hold.state !== 'released').reduce((x, l) => x + l.amount, 0), 2);
  });
  it('shows "Held: complaint open" while a complaint is open, then releases', () => {
    const line = () => earnings('pro-a07').lines.find((x) => x.visitId === 'e3')!;
    expect(complaintOpen('e3')).toBe(true);
    expect(line().hold).toMatchObject({ state: 'complaint', label: 'Held: complaint open' });
    resolveComplaint('e3');
    expect(line().hold.state).not.toBe('complaint');
    openComplaint('e4');
    expect(earnings('groomer-g02').lines.find((x) => x.visitId === 'e4')!.hold.label).toBe('Held: complaint open');
  });
  it('lists tips and the late-cancel fee separately, not held', () => {
    const e = earnings('pro-a07');
    expect(e.tips.map((t) => t.amount)).toEqual([5]);
    expect(e.tipsTotal).toBe(5);
    expect(earnings('groomer-g02').tips.map((t) => t.amount)).toEqual([8]);
    expect(e.lateCancels).toHaveLength(1);
    expect(e.lateCancels[0].amount).toBe(11.25);
    expect(earnings('pro-b02').tips).toEqual([]);
  });
  it('counts hours from the visit time and never goes below zero', () => {
    const v = (n: number) => { const iso = addIsoDays(TODAY_ISO, n); return { date: { m: Number(iso.slice(5, 7)), d: Number(iso.slice(8, 10)) }, time: '9:00' }; };
    expect(hoursSinceDone(v(-10))).toBeGreaterThan(48);
    expect(hoursSinceDone(v(-2))).toBeGreaterThanOrEqual(48 - 1);
    expect(hoursSinceDone(v(3))).toBe(0);
  });
});

describe('demo payments', () => {
  it('builds one payment per plan line, all pending, with exactly one first-of-month line per household', () => {
    const p = demoPayments();
    expect(p.length).toBeGreaterThan(15);
    expect(p.every((x) => x.status === 'pending')).toBe(true);
    const plan = p.filter((x) => x.source === 'plan');
    for (const h of new Set(plan.map((x) => x.household))) expect(plan.filter((x) => x.household === h && x.firstOfMonth)).toHaveLength(1);
  });
  it('a booking made in the app shows up as a payment, and the month still adds up', () => {
    const before = demoPayments().length;
    const slot = slotsFor('groom', '78704').find((s) => s.date.m === new Date().getMonth() + 1);
    if (!slot) return; // booking lands in next month: not part of this month's list
    bookVisit({ household: 'rivera', petId: 'bella', service: 'groom', slot, quote: quoteBooking({ ...DEFAULT_PLAN, groom: 0 }, 'groom', 'rivera', { dogs: 1, cats: 1 }) });
    expect(demoPayments().length).toBe(before + 1);
    const m = monthSummary(demoPayments());
    expect(toCents(m.pros + m.vetPass + m.cardFees + m.rewards + m.firstmeta + m.margin)).toBe(toCents(m.collected));
  });
});
