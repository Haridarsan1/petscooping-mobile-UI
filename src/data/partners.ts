import { createStore } from './createStore';
import type { HouseholdKey } from './households';
import { MONEY_CONFIG } from './money';
import { QR_ROWS } from './qrMatrix';

/**
 * Partners: pet shops, shelters and rescues, apartment managers and realtors that bring customers to PawKeep.
 * Every name below is made up for the demo (Austin, TX). A customer who enters a partner's code or scans its QR
 * gets a welcome offer, and the partner is stored on the household. A reward is owed once, when that customer
 * reaches paid month 2 (the rule lives in money.ts). Rewards are always "pending": nothing is paid in the demo.
 */
export type PartnerKind = 'shop' | 'shelter' | 'apartment' | 'realtor';
export type Partner = { id: string; code: string; name: string; kind: PartnerKind; zip: string; blurb: string; perk: string; storeLine: string };

export const KIND_LABEL: Record<PartnerKind, string> = { shop: 'Pet shop', shelter: 'Shelter or rescue', apartment: 'Apartment manager', realtor: 'Realtor' };
export const WELCOME_OFFER = 'First visit free · demo';
export const PARTNER_NOTE = 'Demo partners with made-up names. Rewards are pending and nothing is paid out.';

export const PARTNERS: Partner[] = [
  { id: 'bark', code: 'PK-BARK', name: 'Barkley’s Pet Supply (demo)', kind: 'shop', zip: '78704', blurb: 'Neighborhood pet shop on South Lamar.', perk: '10% off food at Barkley’s Pet Supply (demo) for PawKeep members · demo', storeLine: '10% off food' },
  { id: 'wags', code: 'PK-WAGS', name: 'Wagging Tails Feed & Pet (demo)', kind: 'shop', zip: '78701', blurb: 'Downtown feed store and treat bar.', perk: '10% off treats at Wagging Tails Feed & Pet (demo) for PawKeep members · demo', storeLine: '10% off treats' },
  { id: 'paws', code: 'PK-PAWS', name: 'Second Chance Paws Rescue (demo)', kind: 'shelter', zip: '78745', blurb: 'Dog rescue with adoption days every Saturday.', perk: 'Adopted from Second Chance Paws Rescue (demo)? A free welcome visit for your new dog · demo', storeLine: 'Free welcome visit' },
  { id: 'resc', code: 'PK-RESC', name: 'Hill Country Rescue (demo)', kind: 'shelter', zip: '78704', blurb: 'Foster-based rescue for dogs and cats.', perk: 'Adopted from Hill Country Rescue (demo)? A free welcome visit for your new pet · demo', storeLine: 'Free welcome visit' },
  { id: 'havn', code: 'PK-HAVN', name: 'Cat Haven Shelter (demo)', kind: 'shelter', zip: '78701', blurb: 'Cat shelter and adoption lounge.', perk: 'Adopted from Cat Haven Shelter (demo)? A free litter starter visit · demo', storeLine: 'Free litter starter visit' },
  { id: 'loft', code: 'PK-LOFT', name: 'The Loft on Lamar Apartments (demo)', kind: 'apartment', zip: '78704', blurb: 'Pet-friendly apartment community.', perk: 'Residents of The Loft on Lamar (demo): first month of Scoop at half price · demo', storeLine: 'Resident rate' },
  { id: 'oaks', code: 'PK-OAKS', name: 'Oakline Apartments (demo)', kind: 'apartment', zip: '78701', blurb: 'Downtown apartments with a pet spa.', perk: 'Residents of Oakline Apartments (demo): first month of Scoop at half price · demo', storeLine: 'Resident rate' },
  { id: 'home', code: 'PK-HOME', name: 'Homebound Realty (demo)', kind: 'realtor', zip: '78704', blurb: 'Realtor team that gifts a move-in visit.', perk: 'Moved with Homebound Realty (demo)? A free first groom as a move-in gift · demo', storeLine: 'Move-in gift' },
];

export const partnerById = (id: string | null | undefined) => PARTNERS.find((p) => p.id === id);
const norm = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, '');
/** Finds a partner by its code. "pk-bark" and " PK-BARK " both work; anything else is not a code. */
export function partnerByCode(code: string): Partner | undefined {
  const c = norm(code);
  return c ? PARTNERS.find((p) => norm(p.code) === c) : undefined;
}

/** The QR payload for a partner. Scanning it with any QR reader gives this text. */
export const qrPayload = (p: Partner) => `pawkeep://partner/${p.code}`;
/** The QR modules (true = dark) for a partner code, generated ahead of time. Null for a code with no matrix. */
export function qrModules(code: string): boolean[][] | null {
  const rows = QR_ROWS[code];
  return rows ? rows.map((r) => r.split('').map((c) => c === '1')) : null;
}

/** The QR as a standalone SVG string (for printing or copying). Dark modules on white with a 4-module quiet zone. */
export function qrSvg(code: string, px = 240): string | null {
  const m = qrModules(code);
  if (!m) return null;
  const n = m.length + 8;
  const rects = m.flatMap((row, y) => row.map((on, x) => (on ? `<rect x="${x + 4}" y="${y + 4}" width="1" height="1"/>` : ''))).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges"><rect width="${n}" height="${n}" fill="#fff"/><g fill="#000">${rects}</g></svg>`;
}

/** One referred customer. household is set when the customer is one of the demo households. */
export type Referral = { id: string; partnerId: string; household?: HouseholdKey; paidMonths: number };

export const SEED_REFERRALS: Referral[] = [
  { id: 'r1', partnerId: 'bark', household: 'nguyen', paidMonths: 2 },
  { id: 'r2', partnerId: 'bark', paidMonths: 3 }, { id: 'r3', partnerId: 'bark', paidMonths: 2 }, { id: 'r4', partnerId: 'bark', paidMonths: 1 },
  { id: 'r5', partnerId: 'bark', paidMonths: 0 }, { id: 'r6', partnerId: 'bark', paidMonths: 1 },
  { id: 'r7', partnerId: 'wags', household: 'patel', paidMonths: 3 }, { id: 'r8', partnerId: 'wags', paidMonths: 2 }, { id: 'r9', partnerId: 'wags', paidMonths: 1 }, { id: 'r10', partnerId: 'wags', paidMonths: 0 },
  { id: 'r11', partnerId: 'paws', paidMonths: 4 }, { id: 'r12', partnerId: 'paws', paidMonths: 2 }, { id: 'r13', partnerId: 'paws', paidMonths: 2 }, { id: 'r14', partnerId: 'paws', paidMonths: 1 }, { id: 'r15', partnerId: 'paws', paidMonths: 1 }, { id: 'r16', partnerId: 'paws', paidMonths: 0 },
  { id: 'r17', partnerId: 'resc', paidMonths: 2 }, { id: 'r18', partnerId: 'resc', paidMonths: 1 }, { id: 'r19', partnerId: 'resc', paidMonths: 0 },
  { id: 'r20', partnerId: 'havn', paidMonths: 3 }, { id: 'r21', partnerId: 'havn', paidMonths: 1 },
  { id: 'r22', partnerId: 'loft', household: 'okafor', paidMonths: 2 }, { id: 'r23', partnerId: 'loft', paidMonths: 2 }, { id: 'r24', partnerId: 'loft', paidMonths: 2 }, { id: 'r25', partnerId: 'loft', paidMonths: 1 }, { id: 'r26', partnerId: 'loft', paidMonths: 1 }, { id: 'r27', partnerId: 'loft', paidMonths: 0 },
  { id: 'r28', partnerId: 'oaks', paidMonths: 2 }, { id: 'r29', partnerId: 'oaks', paidMonths: 1 }, { id: 'r30', partnerId: 'oaks', paidMonths: 0 },
  { id: 'r31', partnerId: 'home', household: 'brooks', paidMonths: 1 }, { id: 'r32', partnerId: 'home', paidMonths: 1 }, { id: 'r33', partnerId: 'home', paidMonths: 0 },
];

type State = { referrals: Referral[]; seq: number; pending: string | null; last: { code: string; household: HouseholdKey } | null };
const initial = (): State => ({ referrals: SEED_REFERRALS.map((r) => ({ ...r })), seq: 1, pending: null, last: null });
export const partnersStore = createStore<State>(initial());
export const resetPartners = () => partnersStore.set(initial());
export const usePartners = () => partnersStore.use();

/** The partner a household came from, if any, with which paid month the household is on (for the reward rule). */
export function referralFor(household: HouseholdKey, referrals: Referral[] = partnersStore.get().referrals): { partnerId: string; monthNumber: number } | undefined {
  const r = referrals.find((x) => x.household === household);
  return r ? { partnerId: r.partnerId, monthNumber: Math.max(1, r.paidMonths) } : undefined;
}

/**
 * Welcome or sign-up: remember a valid code until the customer has a household. Returns the partner, or null when the
 * code is not one of ours. The offer is shown by the caller as WELCOME_OFFER.
 */
export function holdCode(code: string): Partner | null {
  const p = partnerByCode(code);
  if (!p) return null;
  partnersStore.set({ pending: p.code });
  return p;
}

/** Stores the partner on a household. A household keeps its first partner; the same partner twice changes nothing. */
export function applyCode(code: string, household: HouseholdKey): Partner | null {
  const p = partnerByCode(code);
  if (!p) return null;
  const s = partnersStore.get();
  if (!s.referrals.some((r) => r.household === household)) {
    partnersStore.set({ referrals: [...s.referrals, { id: `r-new-${s.seq}`, partnerId: p.id, household, paidMonths: 0 }], seq: s.seq + 1, last: { code: p.code, household } });
  }
  return p;
}

/** At sign-in: moves a code held at welcome onto the household that just signed in. */
export function claimPending(household: HouseholdKey | undefined) {
  const s = partnersStore.get();
  if (!s.pending || !household) return;
  applyCode(s.pending, household);
  partnersStore.set({ pending: null });
}

export const partnerOfHousehold = (household: HouseholdKey, referrals: Referral[] = partnersStore.get().referrals) => partnerById(referrals.find((r) => r.household === household)?.partnerId);

export type PartnerStats = { partner: Partner; signups: number; paying: number; reached2: number; retention: number | null; rewardsOwed: number; rewardCount: number };
/** Signups, paying customers, 2nd-month retention (of those who paid, how many paid a 2nd month) and rewards owed. */
export function statsFor(partner: Partner, referrals: Referral[] = partnersStore.get().referrals): PartnerStats {
  const mine = referrals.filter((r) => r.partnerId === partner.id);
  const paying = mine.filter((r) => r.paidMonths >= 1).length;
  const reached2 = mine.filter((r) => r.paidMonths >= MONEY_CONFIG.rewardAtPaidMonth).length;
  return { partner, signups: mine.length, paying, reached2, retention: paying ? reached2 / paying : null, rewardsOwed: reached2 * MONEY_CONFIG.partnerReward, rewardCount: reached2 };
}
export const allStats = (referrals?: Referral[]) => PARTNERS.map((p) => statsFor(p, referrals));
export const totalsOf = (stats: PartnerStats[]) => ({
  signups: stats.reduce((a, s) => a + s.signups, 0), paying: stats.reduce((a, s) => a + s.paying, 0),
  rewardsOwed: stats.reduce((a, s) => a + s.rewardsOwed, 0), rewardCount: stats.reduce((a, s) => a + s.rewardCount, 0),
});

/** A member perk for one household: shop offers are open to any PawKeep member, the others to customers from that partner. */
export type Perk = { id: string; partner: Partner; text: string; mine: boolean };
export function perksFor(household: HouseholdKey, referrals: Referral[] = partnersStore.get().referrals): Perk[] {
  const own = partnerOfHousehold(household, referrals);
  const list: Perk[] = [];
  if (own) list.push({ id: `perk-${own.id}`, partner: own, text: own.perk, mine: true });
  for (const p of PARTNERS) if (p.kind === 'shop' && p.id !== own?.id) list.push({ id: `perk-${p.id}`, partner: p, text: p.perk, mine: false });
  return list;
}

/** The member card shown at a partner's counter. The ID is made up from the household, and the card says it is a demo. */
export const memberId = (household: HouseholdKey) => `PK-M-${household.toUpperCase().slice(0, 4)}-${(household.length * 137) % 900 + 100}`;
