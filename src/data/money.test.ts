import { MONEY_CONFIG, MONEY_NOTE, Payment, PayKind, SHARES, fmt, holdFor, monthSummary, payForVisit, splitPayment, toCents } from './money';
import { GROOM_PER_SESSION, VET_PRICE } from '../pricing';
import { addOnPrice } from '../pricing/services';

const sumOf = (s: ReturnType<typeof splitPayment>) => SHARES.reduce((a, k) => a + toCents(s[k]), 0);

describe('splitPayment', () => {
  it('splits the demo $69 groom: $51.75 groomer, $2.30 card fee, $14.95 PawKeep', () => {
    const s = splitPayment({ id: 'p', kind: 'groom', amount: GROOM_PER_SESSION });
    expect(GROOM_PER_SESSION).toBe(69);
    expect(s).toMatchObject({ total: 69, pro: 51.75, cardFee: 2.3, referral: 0, firstmeta: 0, partner: 14.95 });
  });
  it('always adds up to the amount paid, to the cent, for every kind and many amounts', () => {
    const kinds: PayKind[] = ['groom', 'train', 'yard', 'litter', 'vet', 'tip', 'late-cancel'];
    const amounts = [0.5, 1, 7.77, 12, 19.75, 22.5, 45, 49, 59.5, 69, 79, 119, 138, 189, 333.33, 1000];
    for (const kind of kinds) for (const amount of amounts) for (const firstOfMonth of [false, true]) {
      const referral = { partnerId: 'x', monthNumber: 2 };
      const s = splitPayment({ id: 'p', kind, amount, firstOfMonth, referral, stops: 4 });
      expect(sumOf(s)).toBe(toCents(amount));
      for (const k of SHARES) expect(Number.isInteger(toCents(s[k]))).toBe(true);
    }
  });
  it('groomers and trainers get 75% of the session price', () => {
    expect(splitPayment({ id: 'p', kind: 'train', amount: 100 }).pro).toBe(75);
    expect(MONEY_CONFIG.proShare).toBe(0.75);
  });
  it('charges the card fee as 2.9% + 30 cents', () => {
    expect(splitPayment({ id: 'p', kind: 'groom', amount: 100 }).cardFee).toBe(3.2);
    expect(splitPayment({ id: 'p', kind: 'groom', amount: 10 }).cardFee).toBe(0.59);
  });
  it('pays the scooper per stop through payroll, using the existing yard and litter rates', () => {
    expect(MONEY_CONFIG.perStop).toEqual({ yard: 14, litter: 12 });
    expect(splitPayment({ id: 'p', kind: 'yard', amount: 79, stops: 4 }).pro).toBe(56);
    expect(splitPayment({ id: 'p', kind: 'litter', amount: 45, stops: 2 }).pro).toBe(24);
    expect(splitPayment({ id: 'p', kind: 'yard', amount: 19.75 }).pro).toBe(14);
  });
  it('passes the vet fee through in full and keeps a flat booking fee', () => {
    const s = splitPayment({ id: 'p', kind: 'vet', amount: VET_PRICE });
    expect(s.vet).toBe(true);
    expect(s.pro).toBe(VET_PRICE - MONEY_CONFIG.vetBookingFee);
    expect(s.partner).toBe(+(MONEY_CONFIG.vetBookingFee - s.cardFee).toFixed(2));
  });
  it('sends tips 100% to the Pro', () => {
    expect(splitPayment({ id: 'p', kind: 'tip', amount: 8 })).toMatchObject({ total: 8, pro: 8, cardFee: 0, partner: 0, referral: 0, firstmeta: 0 });
  });
  it('pays the partner-shop reward once, only at the 2nd paid month', () => {
    const at = (monthNumber: number, firstOfMonth = true) => splitPayment({ id: 'p', kind: 'yard', amount: 79, stops: 4, firstOfMonth, referral: { partnerId: 'shop', monthNumber } }).referral;
    expect(at(1)).toBe(0);
    expect(at(2)).toBe(MONEY_CONFIG.partnerReward);
    expect(at(3)).toBe(0);
    expect(at(2, false)).toBe(0); // only on the month's first payment, so it cannot be paid twice in a month
    expect(splitPayment({ id: 'p', kind: 'yard', amount: 79, stops: 4, firstOfMonth: true }).referral).toBe(0); // not referred
  });
  it('charges the Firstmeta fee once per subscriber per month', () => {
    expect(splitPayment({ id: 'p', kind: 'groom', amount: 69, firstOfMonth: true }).firstmeta).toBe(MONEY_CONFIG.firstmetaPerSubscriber);
    expect(splitPayment({ id: 'p', kind: 'groom', amount: 69 }).firstmeta).toBe(0);
  });
  it('labels the rates as demo', () => { expect(MONEY_NOTE).toBe('Demo rates, not agreed terms'); });
});

describe('monthSummary', () => {
  const payments: Payment[] = [
    { id: '1', kind: 'groom', amount: 69, firstOfMonth: true, referral: { partnerId: 'a', monthNumber: 2 } },
    { id: '2', kind: 'yard', amount: 79, stops: 4 },
    { id: '3', kind: 'vet', amount: 49 },
    { id: '4', kind: 'tip', amount: 5 },
  ];
  it('adds up: collected = Pros + vet pass-through + card fees + rewards + Firstmeta fee + margin', () => {
    const m = monthSummary(payments);
    expect(m.collected).toBe(69 + 79 + 49 + 5);
    expect(toCents(m.pros + m.vetPass + m.cardFees + m.rewards + m.firstmeta + m.margin)).toBe(toCents(m.collected));
    expect(m.vetPass).toBe(44);
    expect(m.rewards).toBe(20);
    expect(m.firstmeta).toBe(4);
    expect(m.count).toBe(4);
  });
  it('is zero for no payments', () => { expect(monthSummary([])).toMatchObject({ collected: 0, margin: 0, count: 0 }); });
});

describe('holds', () => {
  it('holds pay for 48 hours after a visit is done with photos', () => {
    expect(holdFor({ hoursSinceDone: 0, photos: true, complaintOpen: false })).toMatchObject({ state: 'hold', hoursLeft: 48, label: 'On hold · releases in 48h' });
    expect(holdFor({ hoursSinceDone: 30, photos: true, complaintOpen: false })).toMatchObject({ state: 'hold', hoursLeft: 18 });
    expect(holdFor({ hoursSinceDone: 48, photos: true, complaintOpen: false })).toMatchObject({ state: 'released', label: 'Released' });
    expect(holdFor({ hoursSinceDone: 100, photos: true, complaintOpen: false }).state).toBe('released');
  });
  it('keeps holding when there are no photos, and says why', () => {
    expect(holdFor({ hoursSinceDone: 200, photos: false, complaintOpen: false })).toMatchObject({ state: 'photos', label: 'On hold · photos missing' });
  });
  it('says "Held: complaint open" while a complaint is open, however old the visit', () => {
    expect(holdFor({ hoursSinceDone: 500, photos: true, complaintOpen: true })).toMatchObject({ state: 'complaint', label: 'Held: complaint open' });
  });
});

describe('pay for a visit', () => {
  it('uses the 75% rule for grooming and training and nothing for vets', () => {
    expect(payForVisit('groom', addOnPrice('groom'))).toBe(51.75);
    expect(payForVisit('train', addOnPrice('train'))).toBe(44.63);
    expect(payForVisit('yard', addOnPrice('yard'))).toBe(14);
    expect(payForVisit('litter', addOnPrice('litter'))).toBe(12);
    expect(payForVisit('vet', 49)).toBe(0);
  });
  it('formats dollars with cents', () => { expect(fmt(51.75)).toBe('$51.75'); expect(fmt(2)).toBe('$2.00'); expect(fmt(-1.5)).toBe('-$1.50'); });
});
