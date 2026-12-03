/**
 * Money flow: how one payment is split between the Pro, the card network, a partner shop, Firstmeta and PawKeep.
 * PURE and unit-tested. Every rate is a DEMO value from one config object: "Demo rates, not agreed terms".
 * Nothing here moves money: there is no backend, so every payment stays "pending".
 * All math is in whole cents, so the shares always add up to exactly what was paid.
 */
export const MONEY_NOTE = 'Demo rates, not agreed terms';

export const MONEY_CONFIG = {
  /** groomers and trainers get this share of the session price; PawKeep keeps the rest */
  proShare: 0.75,
  /** card fee: percent of the payment plus a fixed amount */
  cardPercent: 0.029,
  cardFixed: 0.3,
  /** the scooper is paid per stop through payroll (the existing yard and litter demo rates) */
  perStop: { yard: 14, litter: 12 },
  /** the vet fee is passed through in full; this flat booking fee is kept by PawKeep and is part of the price the customer sees */
  vetBookingFee: 5,
  /** tips go 100% to the Pro */
  tipShare: 1,
  /** a partner-shop reward, paid once when a referred customer reaches this paid month */
  partnerReward: 20,
  rewardAtPaidMonth: 2,
  /** the Firstmeta platform fee: flat, per active subscriber per month */
  firstmetaPerSubscriber: 4,
  /** a Pro's pay for a visit is held until this long after the visit is done with photos */
  holdHours: 48,
  /** what a customer pays for a late cancel (under 24 hours); the Pro shares in it like a session */
  lateCancelFee: 15,
} as const;

export type PayKind = 'groom' | 'train' | 'yard' | 'litter' | 'vet' | 'tip' | 'late-cancel';
export type Payment = {
  id: string;
  kind: PayKind;
  /** what the customer paid, in dollars */
  amount: number;
  /** scoop payments: how many stops the amount covers (payroll pays per stop) */
  stops?: number;
  /** the first payment of this customer's month: the Firstmeta fee applies, and a partner reward can fall due */
  firstOfMonth?: boolean;
  /** the customer came from a partner shop; monthNumber is which paid month this is (1, 2, 3 ...) */
  referral?: { partnerId: string; monthNumber: number };
};

export type Share = 'pro' | 'cardFee' | 'referral' | 'firstmeta' | 'partner';
export type Split = Record<Share, number> & { total: number; /** the Pro is a vet paid by pass-through */ vet: boolean };

export const SHARE_LABEL: Record<Share, string> = { pro: 'Pro', cardFee: 'Card fee', referral: 'Partner-shop reward', firstmeta: 'Firstmeta platform fee', partner: 'PawKeep (partner margin)' };
export const SHARES: Share[] = ['pro', 'cardFee', 'referral', 'firstmeta', 'partner'];

export const toCents = (dollars: number) => Math.round(dollars * 100);
export const fromCents = (cents: number) => cents / 100;
/** Dollars always with cents (a dollar sign, then 51.75), for money screens. */
export const fmt = (dollars: number) => `${dollars < 0 ? '-' : ''}$${Math.abs(dollars).toFixed(2)}`;

/** What the Pro is paid for a payment, in cents (before nothing else: the card fee comes out of PawKeep's side, not the Pro's). */
function proCents(p: Payment, total: number): number {
  const c = MONEY_CONFIG;
  switch (p.kind) {
    case 'groom':
    case 'train':
    case 'late-cancel': return Math.round(total * c.proShare);
    case 'yard':
    case 'litter': return Math.min(total, toCents(c.perStop[p.kind]) * Math.max(1, p.stops ?? 1));
    case 'vet': return Math.max(0, total - toCents(c.vetBookingFee));
    case 'tip': return Math.round(total * c.tipShare);
  }
}

/**
 * The share for each party. The Pro, the card fee, the partner-shop reward and the Firstmeta fee are worked out first;
 * PawKeep's margin is what is left, so the five shares add up to the amount paid to the cent.
 * A tip is its own payment: 100% to the Pro, and PawKeep absorbs the card fee on it (demo).
 */
export function splitPayment(p: Payment): Split {
  const c = MONEY_CONFIG;
  const total = toCents(p.amount);
  const tip = p.kind === 'tip';
  const pro = proCents(p, total);
  const cardFee = tip || total <= 0 ? 0 : Math.round(total * c.cardPercent + toCents(c.cardFixed));
  const referral = !tip && p.referral && p.firstOfMonth && p.referral.monthNumber === c.rewardAtPaidMonth ? toCents(c.partnerReward) : 0;
  const firstmeta = !tip && p.firstOfMonth ? toCents(c.firstmetaPerSubscriber) : 0;
  const partner = total - pro - cardFee - referral - firstmeta; // what is left, so the five shares add up exactly
  return { total: fromCents(total), pro: fromCents(pro), cardFee: fromCents(cardFee), referral: fromCents(referral), firstmeta: fromCents(firstmeta), partner: fromCents(partner), vet: p.kind === 'vet' };
}

export type MonthSummary = { collected: number; pros: number; vetPass: number; cardFees: number; rewards: number; firstmeta: number; margin: number; count: number };
/** Month totals. collected = pros + vet pass-through + card fees + rewards + Firstmeta fee + margin. */
export function monthSummary(payments: Payment[]): MonthSummary {
  const sum = payments.reduce((a, p) => {
    const s = splitPayment(p);
    a.total += toCents(s.total); a.card += toCents(s.cardFee); a.ref += toCents(s.referral); a.fm += toCents(s.firstmeta); a.margin += toCents(s.partner);
    if (s.vet) a.vet += toCents(s.pro); else a.pro += toCents(s.pro);
    return a;
  }, { total: 0, pro: 0, vet: 0, card: 0, ref: 0, fm: 0, margin: 0 });
  return { collected: fromCents(sum.total), pros: fromCents(sum.pro), vetPass: fromCents(sum.vet), cardFees: fromCents(sum.card), rewards: fromCents(sum.ref), firstmeta: fromCents(sum.fm), margin: fromCents(sum.margin), count: payments.length };
}

/* ------------------------------------- pay for a Pro's visit ------------------------------------- */
export type Hold = { state: 'released' | 'hold' | 'complaint' | 'photos'; label: string; hoursLeft: number };
/** Pay for a finished visit is "On hold" until holdHours after it is done with photos, and "Held: complaint open" while a complaint is open. */
export function holdFor(i: { hoursSinceDone: number; photos: boolean; complaintOpen: boolean }): Hold {
  const left = Math.max(0, Math.ceil(MONEY_CONFIG.holdHours - Math.max(0, i.hoursSinceDone)));
  if (i.complaintOpen) return { state: 'complaint', label: 'Held: complaint open', hoursLeft: left };
  if (!i.photos) return { state: 'photos', label: 'On hold · photos missing', hoursLeft: MONEY_CONFIG.holdHours };
  if (left > 0) return { state: 'hold', label: `On hold · releases in ${left}h`, hoursLeft: left };
  return { state: 'released', label: 'Released', hoursLeft: 0 };
}

/** What a Pro earns for one visit of a service at a session price (dollars). Vets are paid by their own practice. */
export function payForVisit(kind: 'groom' | 'train' | 'yard' | 'litter' | 'vet', sessionPrice: number): number {
  return kind === 'vet' ? 0 : splitPayment({ id: 'visit', kind, amount: sessionPrice, stops: 1 }).pro;
}
