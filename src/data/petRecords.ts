import { SHIFT_DAYS, TODAY_ISO, TODAY_MONTH, TODAY_YEAR, addIsoDays, deepShift } from './today';
import { HOUSEHOLD_PETS, HouseholdId } from './accounts';
import { isFarewell } from './appState';
import { createStore } from './createStore';
import { healthHref } from './healthLinks';
import { pushNotif } from './notifFeed';
import { logEvent } from './timeline';
import { WEIGHT_HISTORY } from './petFacts';
import { liveName } from './petNames';

/**
 * Pet health records, documents and licensing. ALL DEMO DATA: microchip, license, lot and policy numbers are
 * obviously fake, certificates are "DEMO · not valid", and no value here is medical advice. Due dates and healthy
 * ranges exist only because a vet entered them (seed data stands in for the vet). One store shared by every role.
 */
export { TODAY_ISO };
export const SOON_DAYS = 30;
export const DEMO_CERT = 'DEMO · not valid';

export type ItemStatus = 'ok' | 'soon' | 'overdue' | 'expired';
export const STATUS_LABEL: Record<ItemStatus, string> = { ok: 'Up to date', soon: 'Due soon', overdue: 'Overdue', expired: 'Expired' };

const DAY = 86400000;
export const daysUntil = (iso: string, from = TODAY_ISO) => Math.round((Date.parse(iso + 'T00:00:00Z') - Date.parse(from + 'T00:00:00Z')) / DAY);
/** up to date / due soon (within 30 days) / overdue (a due date has passed) / expired (an expiry date has passed) */
export function statusOf(date: string | null | undefined, kind: 'due' | 'expiry' = 'due'): ItemStatus {
  if (!date) return 'ok';
  const d = daysUntil(date);
  if (d < 0) return kind === 'expiry' ? 'expired' : 'overdue';
  return d <= SOON_DAYS ? 'soon' : 'ok';
}
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const fmtDate = (iso: string | null | undefined) => {
  if (!iso) return '–';
  const [y, m, d] = iso.split('-').map(Number);
  return `${MONTHS[m - 1]} ${d}${y === TODAY_YEAR ? '' : `, ${y}`}`;
};
export const petName = (petId: string) => liveName(petId) ?? petId.charAt(0).toUpperCase() + petId.slice(1);
export const householdOfPet = (petId: string): HouseholdId | undefined =>
  (Object.keys(HOUSEHOLD_PETS) as HouseholdId[]).find((h) => HOUSEHOLD_PETS[h].includes(petId));

/* ---------------------------------------------- types ---------------------------------------------- */
export type VaccineType = 'core' | 'recommended';
export type VaccineRec = {
  id: string; petId: string; name: string; type: VaccineType;
  /** null while it is only scheduled by the vet */
  givenOn: string | null; product: string; lot: string; expiresOn: string | null; nextDue: string | null; givenBy: string | null; docId: string | null;
};
export type License = { id: string; petId: string; number: string; issuer: string; issuedOn: string; expiresOn: string; requiresRabies: boolean };
export type Medication = { id: string; petId: string; name: string; dose: string; schedule: string; refillOn: string; log: string[]; prescribedBy: string };
export type WeightEntry = { id: string; petId: string; on: string; lbs: number; by: string };
export type BcsEntry = { id: string; petId: string; on: string; score: number; by: string };
export type DocType = 'vaccine' | 'license' | 'adoption' | 'exam' | 'insurance' | 'training' | 'other';
export type SharedLink = { id: string; expiresOn: string };
export type PetDoc = { id: string; petId: string; type: DocType; title: string; file: string; issuedOn: string; expiresOn: string | null; addedBy: string; links: SharedLink[]; demo: boolean };
export type Symptom = { id: string; petId: string; on: string; kinds: string[]; note: string; flagged: boolean };
export type OwnerQuestion = { id: string; petId: string; on: string; text: string; answer?: string; answeredBy?: string };
export type FollowUp = { id: string; petId: string; text: string; due: string; by: string; done: boolean };
export type RecordsRequest = { id: string; petId: string; clinic: string; status: 'Requested' | 'Received'; on: string };
export type PetProfileRec = {
  microchip: string; allergies: string[]; diet: string; neuter: string; insurance: { provider: string; policy: string } | null;
  vetContact: string; emergencyVet: string; healthyRange: { min: number; max: number; setBy: string } | null;
};

/* ------------------------------------------- credentials ------------------------------------------- */
export type CredKind = 'vet-license' | 'trainer-cert' | 'groomer-cert' | 'background';
export type Review = 'pending' | 'verified' | 'update' | 'rejected';
export type Credential = {
  id: string; staffId: string; kind: CredKind;
  /** license state, certifying body or check provider */
  issuer: string; credential: string; number: string; expiresOn: string | null; ceHours?: { done: number; need: number };
  review: Review; reason?: string; reviewedBy?: string;
};
export type CredDisplay = 'pending' | 'verified' | 'expiring' | 'expired' | 'update' | 'rejected';
export const EXPIRING_DAYS = 60;
export function credDisplay(c: Credential): CredDisplay {
  if (c.review !== 'verified') return c.review;
  if (!c.expiresOn) return 'verified';
  const d = daysUntil(c.expiresOn);
  return d < 0 ? 'expired' : d <= EXPIRING_DAYS ? 'expiring' : 'verified';
}
export const CRED_LABEL: Record<CredDisplay, string> = { pending: 'Pending', verified: 'Verified', expiring: 'Expiring', expired: 'Expired', update: 'Update requested', rejected: 'Rejected' };
export const CRED_KIND_LABEL: Record<CredKind, string> = { 'vet-license': 'State veterinary license', 'trainer-cert': 'Voluntary certification', 'groomer-cert': 'Voluntary certification', background: 'Background check' };
export const DEMO_VERIFICATION = 'Demo verification';

/* ----------------------------------------------- seed ----------------------------------------------- */
const V3 = 'vet-v03';
const vac = (id: string, petId: string, name: string, type: VaccineType, givenOn: string | null, nextDue: string | null, lot: string, expiresOn: string | null, docId: string | null): VaccineRec => ({
  id, petId, name, type, givenOn, product: givenOn ? `DEMO ${name} product` : '–', lot: givenOn ? lot : '–', expiresOn: givenOn ? expiresOn : null, nextDue, givenBy: givenOn ? V3 : null, docId,
});
const doc = (id: string, petId: string, type: DocType, title: string, issuedOn: string, expiresOn: string | null, addedBy: string, demo = true): PetDoc => ({
  id, petId, type, title, file: `demo-${id}.pdf`, issuedOn, expiresOn, addedBy, links: [], demo,
});
const wt = (petId: string) => (WEIGHT_HISTORY[petId] ?? []).map((w, i): WeightEntry => {
  const [mon, day] = w.label.split(' ');
  const m = MONTHS.indexOf(mon) + 1;
  // WEIGHT_HISTORY labels are already on the real calendar, but the whole seed is shifted once more below, so write the authored (unshifted) day.
  const y = m > TODAY_MONTH + 6 ? TODAY_YEAR - 1 : m < TODAY_MONTH - 6 ? TODAY_YEAR + 1 : TODAY_YEAR;
  const real = `${y}-${String(m).padStart(2, '0')}-${String(Number(day)).padStart(2, '0')}`;
  return { id: `w-${petId}-${i}`, petId, on: addIsoDays(real, -SHIFT_DAYS), lbs: w.lbs, by: V3 };
});

type State = {
  profiles: Record<string, PetProfileRec>;
  vaccines: VaccineRec[]; licenses: License[]; meds: Medication[]; weights: WeightEntry[]; bcs: BcsEntry[];
  docs: PetDoc[]; symptoms: Symptom[]; questions: OwnerQuestion[]; followUps: FollowUp[]; requests: RecordsRequest[];
  credentials: Credential[]; seq: number;
};

const seed = (): State => deepShift<State>({
  profiles: {
    bella: { microchip: 'DEMO-000-0001', allergies: ['None recorded'], diet: 'Puppy kibble, 3 meals a day', neuter: 'Not yet', insurance: { provider: 'Demo Pet Cover', policy: 'DEMO-POL-0001' }, vetContact: 'Independent vet V-03 · 555-0100 (demo)', emergencyVet: 'Demo 24/7 Animal Hospital · 555-0199 (demo)', healthyRange: { min: 44, max: 52, setBy: V3 } },
    milo: { microchip: 'DEMO-000-0002', allergies: ['Chicken (owner reported)'], diet: 'Wet and dry cat food, twice a day', neuter: 'Neutered', insurance: null, vetContact: 'Independent vet V-03 · 555-0100 (demo)', emergencyVet: 'Demo 24/7 Animal Hospital · 555-0199 (demo)', healthyRange: { min: 10, max: 11.5, setBy: V3 } },
    pepper: { microchip: 'DEMO-000-0003', allergies: ['Grain (owner reported)'], diet: 'Senior kibble, twice a day', neuter: 'Spayed', insurance: { provider: 'Demo Pet Cover', policy: 'DEMO-POL-0003' }, vetContact: 'Independent vet V-03 · 555-0100 (demo)', emergencyVet: 'Demo 24/7 Animal Hospital · 555-0199 (demo)', healthyRange: { min: 23, max: 26, setBy: V3 } },
  },
  vaccines: [
    vac('vx-bella-dhpp', 'bella', 'DHPP', 'core', '2026-11-02', '2027-11-02', 'DEMO-LOT-1001', '2027-06-30', 'd-bella-dhpp'),
    vac('vx-bella-rabies', 'bella', 'Rabies', 'core', null, '2026-12-12', '', null, null),
    vac('vx-bella-bord', 'bella', 'Bordetella', 'recommended', '2026-10-20', '2027-04-20', 'DEMO-LOT-1002', '2027-03-31', 'd-bella-bord'),
    vac('vx-milo-fvrcp', 'milo', 'FVRCP', 'core', '2026-03-05', '2027-03-05', 'DEMO-LOT-2001', '2027-01-31', 'd-milo-fvrcp'),
    vac('vx-milo-rabies', 'milo', 'Rabies', 'core', '2025-12-10', '2026-12-10', 'DEMO-LOT-2002', '2026-12-31', 'd-milo-rabies'),
    vac('vx-pepper-dhpp', 'pepper', 'DHPP', 'core', '2026-04-12', '2027-04-12', 'DEMO-LOT-3001', '2027-02-28', 'd-pepper-dhpp'),
    vac('vx-pepper-rabies', 'pepper', 'Rabies', 'core', '2025-12-20', '2026-12-20', 'DEMO-LOT-3002', '2027-01-31', 'd-pepper-rabies'),
    vac('vx-pepper-bord', 'pepper', 'Bordetella', 'recommended', '2026-05-30', '2026-11-30', 'DEMO-LOT-3003', '2026-12-31', 'd-pepper-bord'),
  ],
  licenses: [
    { id: 'lic-bella', petId: 'bella', number: 'DEMO-L-0001', issuer: 'Demo city or county', issuedOn: '2026-04-10', expiresOn: '2027-04-10', requiresRabies: true },
    { id: 'lic-pepper', petId: 'pepper', number: 'DEMO-L-0003', issuer: 'Demo city or county', issuedOn: '2025-12-30', expiresOn: '2026-12-30', requiresRabies: true },
  ],
  meds: [
    { id: 'm-bella-heart', petId: 'bella', name: 'Heartworm prevention', dose: '1 chew (demo dose)', schedule: 'Monthly · next Fri, Nov 27', refillOn: '2027-01-15', log: ['2026-10-29'], prescribedBy: V3 },
    { id: 'm-bella-flea', petId: 'bella', name: 'Flea & tick', dose: '1 chew (demo dose)', schedule: 'Monthly · next Tue, Dec 1', refillOn: '2026-12-20', log: ['2026-10-31'], prescribedBy: V3 },
    { id: 'm-milo-flea', petId: 'milo', name: 'Flea & tick', dose: '1 spot-on (demo dose)', schedule: 'Monthly · next Tue, Dec 1', refillOn: '2026-12-18', log: ['2026-10-31'], prescribedBy: V3 },
    { id: 'm-pepper-joint', petId: 'pepper', name: 'Joint supplement', dose: '1 chew (demo dose)', schedule: 'Daily with breakfast', refillOn: '2026-12-08', log: ['2026-11-26'], prescribedBy: V3 },
  ],
  weights: [...wt('bella'), ...wt('milo'), ...wt('pepper')],
  bcs: [
    { id: 'b-bella-1', petId: 'bella', on: '2026-11-02', score: 5, by: V3 }, { id: 'b-milo-1', petId: 'milo', on: '2026-11-02', score: 5, by: V3 },
    { id: 'b-pepper-1', petId: 'pepper', on: '2026-06-09', score: 6, by: V3 }, { id: 'b-pepper-2', petId: 'pepper', on: '2026-09-14', score: 6, by: V3 },
  ],
  docs: [
    doc('d-bella-dhpp', 'bella', 'vaccine', 'DHPP certificate', '2026-11-02', '2027-06-30', V3),
    doc('d-bella-bord', 'bella', 'vaccine', 'Bordetella certificate', '2026-10-20', '2027-03-31', V3),
    doc('d-bella-adopt', 'bella', 'adoption', 'Adoption record', '2026-10-18', null, 'Maya'),
    doc('d-bella-exam', 'bella', 'exam', 'Wellness exam notes', '2026-11-02', null, V3),
    doc('d-bella-lic', 'bella', 'license', 'Dog license application (demo)', '2026-04-10', '2027-04-10', 'Maya'),
    doc('d-milo-fvrcp', 'milo', 'vaccine', 'FVRCP certificate', '2026-03-05', '2027-01-31', V3),
    doc('d-milo-rabies', 'milo', 'vaccine', 'Rabies certificate', '2025-12-10', '2026-12-31', V3),
    doc('d-milo-adopt', 'milo', 'adoption', 'Adoption record', '2026-10-18', null, 'Maya'),
    doc('d-pepper-dhpp', 'pepper', 'vaccine', 'DHPP certificate', '2026-04-12', '2027-02-28', V3),
    doc('d-pepper-rabies', 'pepper', 'vaccine', 'Rabies certificate', '2025-12-20', '2027-01-31', V3),
    doc('d-pepper-bord', 'pepper', 'vaccine', 'Bordetella certificate', '2026-05-30', '2026-12-31', V3),
    doc('d-pepper-ins', 'pepper', 'insurance', 'Insurance card (demo)', '2026-01-02', '2027-01-02', 'Ruth'),
  ],
  symptoms: [], questions: [], followUps: [], requests: [],
  credentials: [
    { id: 'c-v03-lic', staffId: 'vet-v03', kind: 'vet-license', issuer: 'Demo State veterinary board', credential: 'State veterinary license', number: 'DEMO-VL-0003', expiresOn: '2027-08-31', review: 'verified', reviewedBy: 'Operations admin' },
    { id: 'c-v05-lic', staffId: 'vet-v05', kind: 'vet-license', issuer: 'Demo State veterinary board', credential: 'State veterinary license', number: 'DEMO-VL-0005', expiresOn: '2028-02-28', review: 'pending' },
    { id: 'c-t01-ccpdt', staffId: 'trainer-t01', kind: 'trainer-cert', issuer: 'CCPDT (voluntary certification)', credential: 'CPDT-KA', number: 'DEMO-CERT-0101', expiresOn: '2027-06-30', ceHours: { done: 18, need: 36 }, review: 'verified', reviewedBy: 'Operations admin' },
    { id: 'c-t01-iaabc', staffId: 'trainer-t01', kind: 'trainer-cert', issuer: 'IAABC (voluntary certification)', credential: 'Certified Dog Behavior Consultant', number: 'DEMO-CERT-0102', expiresOn: '2026-12-15', ceHours: { done: 10, need: 10 }, review: 'verified', reviewedBy: 'Operations admin' },
    { id: 'c-t01-kpa', staffId: 'trainer-t01', kind: 'trainer-cert', issuer: 'KPA (voluntary certification)', credential: 'KPA Certified Training Partner', number: 'DEMO-CERT-0103', expiresOn: null, review: 'pending' },
    { id: 'c-g02-cert', staffId: 'groomer-g02', kind: 'groomer-cert', issuer: 'Demo grooming academy (voluntary certification)', credential: 'Certified professional groomer', number: 'DEMO-CERT-0201', expiresOn: '2027-11-30', review: 'verified', reviewedBy: 'Operations admin' },
    { id: 'c-g02-first', staffId: 'groomer-g02', kind: 'groomer-cert', issuer: 'Demo pet first-aid course (voluntary certification)', credential: 'Pet first aid and CPR', number: 'DEMO-CERT-0202', expiresOn: '2027-04-30', review: 'verified', reviewedBy: 'Operations admin' },
    { id: 'c-g02-bg', staffId: 'groomer-g02', kind: 'background', issuer: 'Demo screening service', credential: 'Background check', number: 'DEMO-BG-0202', expiresOn: '2027-08-31', review: 'verified', reviewedBy: 'Operations admin' },
    { id: 'c-a07-bg', staffId: 'pro-a07', kind: 'background', issuer: 'Demo screening service', credential: 'Background check', number: 'DEMO-BG-0007', expiresOn: '2027-09-30', review: 'verified', reviewedBy: 'Operations admin' },
    { id: 'c-b02-bg', staffId: 'pro-b02', kind: 'background', issuer: 'Demo screening service', credential: 'Background check', number: 'DEMO-BG-0002', expiresOn: '2027-05-31', review: 'verified', reviewedBy: 'Operations admin' },
    { id: 'c-c11-bg', staffId: 'pro-c11', kind: 'background', issuer: 'Demo screening service', credential: 'Background check', number: 'DEMO-BG-0011', expiresOn: '2026-12-20', review: 'verified', reviewedBy: 'Operations admin' },
    { id: 'c-v03-bg', staffId: 'vet-v03', kind: 'background', issuer: 'Demo screening service', credential: 'Background check', number: 'DEMO-BG-0103', expiresOn: '2027-10-31', review: 'verified', reviewedBy: 'Operations admin' },
  ],
  seq: 1,
});

export const recordsStore = createStore<State>(seed());
export const resetRecords = () => recordsStore.set(seed());
export const useRecords = () => recordsStore.use();
const nextId = (p: string) => { const n = recordsStore.get().seq; recordsStore.set({ seq: n + 1 }); return `${p}-${n}`; };

/* -------------------------------------------- selectors -------------------------------------------- */
const R = () => recordsStore.get();
export const profileOf = (petId: string): PetProfileRec | undefined => R().profiles[petId];
export const vaccinesOf = (petId: string) => R().vaccines.filter((v) => v.petId === petId);
export const licenceOf = (petId: string) => R().licenses.find((l) => l.petId === petId);
export const medsOf = (petId: string) => R().meds.filter((m) => m.petId === petId);
export const weightsOf = (petId: string) => R().weights.filter((w) => w.petId === petId).sort((a, b) => a.on.localeCompare(b.on));
export const bcsOf = (petId: string) => R().bcs.filter((b) => b.petId === petId).sort((a, b) => a.on.localeCompare(b.on));
export const docsOf = (petId: string) => R().docs.filter((d) => d.petId === petId);
export const symptomsOf = (petId: string) => R().symptoms.filter((s) => s.petId === petId);
export const questionsOf = (petId: string) => R().questions.filter((q) => q.petId === petId);
export const followUpsOf = (petId: string) => R().followUps.filter((f) => f.petId === petId);
export const requestsOf = (petId: string) => R().requests.filter((r) => r.petId === petId);
export const docById = (id: string | null | undefined) => R().docs.find((d) => d.id === id);

/** Status of one vaccine: scheduled-only (not yet given) and past-due items count as due soon or overdue by their due date. */
export function vaccineStatus(v: VaccineRec): ItemStatus {
  if (v.expiresOn && statusOf(v.expiresOn, 'expiry') === 'expired') return 'expired';
  if (!v.givenOn && !v.nextDue) return 'overdue';
  return statusOf(v.nextDue, 'due');
}
/** A rabies vaccine counts as current when it was given and neither its expiry nor its next-due date has passed. */
export function rabiesCurrent(petId: string): boolean {
  const v = vaccinesOf(petId).find((x) => x.name === 'Rabies');
  return !!v && !!v.givenOn && vaccineStatus(v) !== 'expired' && vaccineStatus(v) !== 'overdue';
}
export type LicenceCheck = { status: ItemStatus; blocked: boolean; message: string };
export function licenceCheck(petId: string): LicenceCheck | null {
  const l = licenceOf(petId);
  if (!l) return null;
  const st = statusOf(l.expiresOn, 'expiry');
  const blocked = l.requiresRabies && !rabiesCurrent(petId);
  const message = blocked ? 'Many areas need a current rabies vaccine to renew. Check your city’s rules.' : st === 'expired' ? 'Expired. Renew it' : st === 'soon' ? `Expires ${fmtDate(l.expiresOn)}` : `Valid until ${fmtDate(l.expiresOn)}`;
  return { status: blocked ? (st === 'ok' ? 'soon' : st) : st, blocked, message };
}
export const LICENSE_NOTE = 'Rules vary by city or county; check yours.';

export type AttentionItem = { id: string; petId: string; kind: 'vaccine' | 'license' | 'med' | 'rabies-license'; title: string; /** two or three words for compact rows */ short: string; sub: string; date: string; status: ItemStatus; href: string; action: string };
const sortDate = (a: AttentionItem, b: AttentionItem) => a.date.localeCompare(b.date);
/** Everything that needs the owner, sorted by date. A farewell pet gets no reminders at all. */
export function needsAttentionForPet(petId: string): AttentionItem[] {
  if (isFarewell(petId)) return [];
  const name = petName(petId);
  const out: AttentionItem[] = [];
  for (const v of vaccinesOf(petId)) {
    const st = vaccineStatus(v);
    if (st === 'ok') continue;
    const date = v.nextDue ?? TODAY_ISO;
    out.push({ id: `a-${v.id}`, petId, kind: 'vaccine', short: `${name} · ${v.name}`, title: `${name}’s ${v.name} ${st === 'expired' ? 'has expired' : st === 'overdue' ? 'is overdue' : 'is due soon'}`, sub: `${st === 'soon' || !v.givenOn ? 'Due' : 'Was due'} ${fmtDate(date)} · set by the vet`, date, status: st, href: healthHref(petId, 'vaccines'), action: 'Open vaccines' });
  }
  const lc = licenceCheck(petId);
  const l = licenceOf(petId);
  if (l && lc) {
    if (lc.blocked) out.push({ id: `a-${l.id}-rabies`, petId, kind: 'rabies-license', short: `${name} · License`, title: `${name}: many areas need a current rabies vaccine to renew. Check your city’s rules.`, sub: `${name}’s license expires ${fmtDate(l.expiresOn)}`, date: l.expiresOn < TODAY_ISO ? l.expiresOn : (vaccinesOf(petId).find((x) => x.name === 'Rabies')?.nextDue ?? l.expiresOn), status: lc.status, href: healthHref(petId, 'documents'), action: 'Open license' });
    else if (lc.status !== 'ok') out.push({ id: `a-${l.id}`, petId, kind: 'license', short: `${name} · License`, title: `${name}’s license ${lc.status === 'expired' ? 'has expired' : 'renews soon'}`, sub: LICENSE_NOTE, date: l.expiresOn, status: lc.status, href: healthHref(petId, 'documents'), action: 'Renew' });
  }
  for (const m of medsOf(petId)) {
    const st = statusOf(m.refillOn, 'due');
    if (st !== 'ok') out.push({ id: `a-${m.id}`, petId, kind: 'med', short: `${name} · ${m.name}`, title: `${name}’s ${m.name} refill`, sub: `Refill by ${fmtDate(m.refillOn)}`, date: m.refillOn, status: st, href: healthHref(petId, 'meds'), action: 'Open meds' });
  }
  return out.sort(sortDate);
}
export function needsAttention(householdId: HouseholdId): AttentionItem[] {
  return HOUSEHOLD_PETS[householdId].flatMap(needsAttentionForPet).sort(sortDate);
}

/** Pet compliance for Ops: expiring or missing rabies, and the license. */
export type ComplianceRow = { petId: string; household: HouseholdId; issues: { label: string; status: ItemStatus }[] };
export function complianceFor(petId: string): ComplianceRow['issues'] {
  const issues: ComplianceRow['issues'] = [];
  const r = vaccinesOf(petId).find((v) => v.name === 'Rabies');
  if (!r) issues.push({ label: 'No rabies record', status: 'overdue' });
  else if (vaccineStatus(r) !== 'ok') issues.push({ label: `Rabies ${STATUS_LABEL[vaccineStatus(r)].toLowerCase()}${r.nextDue ? ` (${fmtDate(r.nextDue)})` : ''}`, status: vaccineStatus(r) });
  const lc = licenceCheck(petId);
  if (lc && lc.status !== 'ok') issues.push({ label: `License: ${lc.message.toLowerCase()}`, status: lc.status });
  return issues;
}
export function complianceReport(): ComplianceRow[] {
  return (Object.keys(HOUSEHOLD_PETS) as HouseholdId[]).flatMap((h) => HOUSEHOLD_PETS[h].map((petId) => ({ petId, household: h, issues: complianceFor(petId) }))).filter((r) => r.issues.length);
}

/** Overview numbers for the Health hub rings. */
export function healthSummary(petId: string) {
  const vs = vaccinesOf(petId);
  const ok = vs.filter((v) => vaccineStatus(v) === 'ok').length;
  const meds = medsOf(petId);
  const medsOk = meds.filter((m) => statusOf(m.refillOn) === 'ok').length;
  const docs = docsOf(petId);
  const docsOk = docs.filter((d) => statusOf(d.expiresOn, 'expiry') === 'ok').length;
  return { vaccines: { ok, total: vs.length }, meds: { ok: medsOk, total: meds.length }, docs: { ok: docsOk, total: docs.length } };
}

/** Search across a pet's vaccines, meds, documents, weights and notes. */
export type SearchHit = { id: string; group: string; title: string; sub: string; tab: 'vaccines' | 'meds' | 'monitoring' | 'documents' };
export function searchRecords(petId: string, q: string): SearchHit[] {
  const s = q.trim().toLowerCase();
  if (!s) return [];
  const has = (...t: string[]) => t.some((x) => x.toLowerCase().includes(s));
  const hits: SearchHit[] = [];
  for (const v of vaccinesOf(petId)) if (has(v.name, v.product, v.lot, v.type)) hits.push({ id: v.id, group: 'Vaccine', title: v.name, sub: v.givenOn ? `Given ${fmtDate(v.givenOn)} · lot ${v.lot}` : `Due ${fmtDate(v.nextDue)}`, tab: 'vaccines' });
  for (const m of medsOf(petId)) if (has(m.name, m.dose, m.schedule)) hits.push({ id: m.id, group: 'Medicine', title: m.name, sub: m.schedule, tab: 'meds' });
  for (const d of docsOf(petId)) if (has(d.title, d.type)) hits.push({ id: d.id, group: 'Document', title: d.title, sub: d.expiresOn ? `Expires ${fmtDate(d.expiresOn)}` : `Added ${fmtDate(d.issuedOn)}`, tab: 'documents' });
  for (const w of weightsOf(petId)) if (has(`${w.lbs} lbs`, 'weight')) hits.push({ id: w.id, group: 'Weight', title: `${w.lbs} lbs`, sub: fmtDate(w.on), tab: 'monitoring' });
  for (const n of symptomsOf(petId)) if (has(n.note, ...n.kinds)) hits.push({ id: n.id, group: 'Symptom log', title: n.kinds.join(', '), sub: n.note || fmtDate(n.on), tab: 'monitoring' });
  return hits;
}

/* ------------------------------------------- credentials ------------------------------------------- */
export const credentialsFor = (staffId: string) => R().credentials.filter((c) => c.staffId === staffId);
/** Worst credential status for a person: used by every "verified" badge. */
/** One status for a set of credentials: a problem outranks everything; a credential still awaiting review does not un-verify someone who already has a verified one. */
function worstOf(ds: CredDisplay[]): CredDisplay {
  if (!ds.length) return 'pending';
  for (const bad of ['rejected', 'expired', 'update'] as CredDisplay[]) if (ds.includes(bad)) return bad;
  if (ds.includes('expiring')) return 'expiring';
  return ds.includes('verified') ? 'verified' : 'pending';
}
export function staffVerification(staffId: string): CredDisplay {
  return worstOf(credentialsFor(staffId).map(credDisplay));
}
export const isVerifiedStaff = (staffId: string) => ['verified', 'expiring'].includes(staffVerification(staffId));
export type QueueItem = Credential & { display: CredDisplay };
/** Ops queue: anything not simply verified, then the rest, most urgent first. */
export function verificationQueue(): QueueItem[] {
  const rank: Record<CredDisplay, number> = { rejected: 0, expired: 1, update: 2, pending: 3, expiring: 4, verified: 5 };
  return R().credentials.map((c) => ({ ...c, display: credDisplay(c) })).sort((a, b) => rank[a.display] - rank[b.display]);
}
export function reviewCredential(id: string, action: 'approve' | 'update' | 'reject', by: string, reason?: string): boolean {
  const c = R().credentials.find((x) => x.id === id);
  if (!c) return false;
  if (action !== 'approve' && !reason?.trim()) return false;
  const review: Review = action === 'approve' ? 'verified' : action === 'update' ? 'update' : 'rejected';
  recordsStore.set((s) => ({ credentials: s.credentials.map((x) => (x.id === id ? { ...x, review, reason: action === 'approve' ? undefined : reason!.trim(), reviewedBy: by } : x)) }));
  return true;
}
export const expiryAlerts = () => verificationQueue().filter((q) => q.display === 'expiring' || q.display === 'expired');

/* ------------------------------------------ cross-role writes ------------------------------------------ */
const notifyOwner = (petId: string, id: string, title: string, body: string, href: string) => {
  const h = householdOfPet(petId);
  if (h) pushNotif({ id, pet: petId, household: h, group: 'Today', title, body, kind: 'shield', href, category: 'health' });
};

export type VaccineInput = { petId: string; name: string; product: string; lot: string; expiresOn: string; nextDue: string; givenOn?: string; by?: string; /** the caller already notified and logged (legacy moments flow) */ silent?: boolean };
/**
 * A vet records a vaccine: updates the owner's wallet, makes a "DEMO · not valid" certificate, and (because every
 * check is derived) the license check, Needs attention and the Ops compliance list update at once.
 */
export function recordVaccine(i: VaccineInput): VaccineRec {
  const by = i.by ?? V3;
  const type: VaccineType = ['Rabies', 'DHPP', 'FVRCP'].includes(i.name) ? 'core' : 'recommended';
  const docId = nextId(`d-${i.petId}-${i.name.toLowerCase()}`);
  const given = i.givenOn ?? TODAY_ISO;
  const existing = vaccinesOf(i.petId).find((v) => v.name === i.name);
  const rec: VaccineRec = { id: existing?.id ?? nextId(`vx-${i.petId}`), petId: i.petId, name: i.name, type: existing?.type ?? type, givenOn: given, product: i.product || `DEMO ${i.name} product`, lot: i.lot || 'DEMO-LOT-0000', expiresOn: i.expiresOn, nextDue: i.nextDue, givenBy: by, docId };
  const certificate: PetDoc = { id: docId, petId: i.petId, type: 'vaccine', title: `${i.name} certificate`, file: `demo-${docId}.pdf`, issuedOn: given, expiresOn: i.expiresOn, addedBy: by, links: [], demo: true };
  recordsStore.set((s) => ({ vaccines: existing ? s.vaccines.map((v) => (v.id === existing.id ? rec : v)) : [...s.vaccines, rec], docs: [...s.docs, certificate] }));
  if (i.silent) return rec;
  notifyOwner(i.petId, `n-vx-${rec.id}-${given}`, `${i.name} added to ${petName(i.petId)}’s health wallet`, 'Recorded today by an independent licensed veterinarian. The certificate is in Documents.', healthHref(i.petId, 'vaccines'));
  const h = householdOfPet(i.petId);
  if (h) logEvent({ household: h, petId: i.petId, actor: by === V3 ? 'Independent vet V-03' : by, kind: 'health', text: `${i.name} vaccine recorded (lot ${rec.lot}). Next due ${fmtDate(i.nextDue)}.` });
  return rec;
}

export function recordWeight(petId: string, lbs: number, by = V3) {
  if (!(lbs > 0)) return;
  recordsStore.set((s) => ({ weights: [...s.weights, { id: nextId(`w-${petId}`), petId, on: TODAY_ISO, lbs, by }] }));
  const h = householdOfPet(petId);
  if (h) logEvent({ household: h, petId, actor: by === V3 ? 'Independent vet V-03' : by, kind: 'health', text: `Weight recorded: ${lbs} lbs.` });
}
export function recordBcs(petId: string, score: number, by = V3) {
  const s9 = Math.max(1, Math.min(9, Math.round(score)));
  recordsStore.set((s) => ({ bcs: [...s.bcs, { id: nextId(`b-${petId}`), petId, on: TODAY_ISO, score: s9, by }] }));
}
export function setHealthyRange(petId: string, min: number, max: number, by = V3) {
  if (!(min > 0) || !(max >= min)) return;
  recordsStore.set((s) => ({ profiles: { ...s.profiles, [petId]: { ...s.profiles[petId], healthyRange: { min, max, setBy: by } } } }));
}
export function addMedication(petId: string, m: { name: string; dose: string; schedule: string; refillOn: string }, by = V3) {
  if (!m.name.trim()) return;
  recordsStore.set((s) => ({ meds: [...s.meds, { id: nextId(`m-${petId}`), petId, name: m.name.trim(), dose: m.dose.trim() || 'As directed (demo)', schedule: m.schedule.trim() || 'As directed', refillOn: m.refillOn, log: [], prescribedBy: by }] }));
  notifyOwner(petId, `n-med-${petId}-${m.name}`, `${m.name} added for ${petName(petId)}`, 'Your vet added a medicine. See the schedule in Meds.', healthHref(petId, 'meds'));
}
/** Owner marks a dose given. Never twice in one day. */
export function logDose(medId: string, on = TODAY_ISO): boolean {
  const m = R().meds.find((x) => x.id === medId);
  if (!m || m.log.includes(on)) return false;
  recordsStore.set((s) => ({ meds: s.meds.map((x) => (x.id === medId ? { ...x, log: [...x.log, on] } : x)) }));
  return true;
}
/** Takes back a dose the owner logged by mistake (the care log's undo). */
export function unlogDose(medId: string, on = TODAY_ISO): boolean {
  const m = R().meds.find((x) => x.id === medId);
  if (!m || !m.log.includes(on)) return false;
  recordsStore.set((s) => ({ meds: s.meds.map((x) => (x.id === medId ? { ...x, log: x.log.filter((d) => d !== on) } : x)) }));
  return true;
}
export const doseGivenToday = (m: Medication) => m.log.includes(TODAY_ISO);

export function addFollowUp(petId: string, text: string, due: string, by = V3) {
  if (!text.trim()) return;
  recordsStore.set((s) => ({ followUps: [...s.followUps, { id: nextId('f'), petId, text: text.trim(), due, by, done: false }] }));
}
export function requestRecordsFrom(petId: string, clinic: string) {
  if (!clinic.trim()) return;
  recordsStore.set((s) => ({ requests: [...s.requests, { id: nextId('rq'), petId, clinic: clinic.trim(), status: 'Requested', on: TODAY_ISO }] }));
}
export function receiveRecords(id: string) { recordsStore.set((s) => ({ requests: s.requests.map((r) => (r.id === id ? { ...r, status: 'Received' } : r)) })); }

export const SYMPTOM_KINDS = ['Appetite', 'Energy', 'Vomiting', 'Diarrhea', 'Itching', 'Limping', 'Other'];
/** These entries are flagged for the care team (a gentle nudge, never a diagnosis). */
export const FLAG_KINDS = ['Vomiting', 'Diarrhea', 'Limping'];
export const WORRY_LINE = 'If you’re worried, message the care team or contact your vet. This log is not medical advice.';
export function addSymptom(petId: string, kinds: string[], note: string): Symptom | null {
  if (!kinds.length && !note.trim()) return null;
  const flagged = kinds.some((k) => FLAG_KINDS.includes(k));
  const entry: Symptom = { id: nextId('s'), petId, on: TODAY_ISO, kinds, note: note.trim(), flagged };
  recordsStore.set((s) => ({ symptoms: [entry, ...s.symptoms] }));
  const h = householdOfPet(petId);
  if (h) logEvent({ household: h, petId, actor: `${petName(petId)}’s owner`, kind: 'health', text: `Symptom log · ${kinds.join(', ') || 'note'}${note.trim() ? `: ${note.trim()}` : ''}.${flagged ? ' Flagged for the care team.' : ''}` });
  return entry;
}
export const flaggedSymptoms = () => R().symptoms.filter((s) => s.flagged);

export function askVet(petId: string, text: string) {
  if (!text.trim()) return;
  recordsStore.set((s) => ({ questions: [...s.questions, { id: nextId('q'), petId, on: TODAY_ISO, text: text.trim() }] }));
  const h = householdOfPet(petId);
  if (h) logEvent({ household: h, petId, actor: `${petName(petId)}’s owner`, kind: 'health', text: `Question for the vet: ${text.trim()}` });
}
export function answerQuestion(id: string, answer: string, by = 'Independent vet V-03') {
  if (!answer.trim()) return;
  const q = R().questions.find((x) => x.id === id);
  if (!q) return;
  recordsStore.set((s) => ({ questions: s.questions.map((x) => (x.id === id ? { ...x, answer: answer.trim(), answeredBy: by } : x)) }));
  notifyOwner(q.petId, `n-ans-${id}`, `Your vet replied about ${petName(q.petId)}`, answer.trim().slice(0, 90), healthHref(q.petId, 'monitoring'));
}

/* documents */
export function addDocument(petId: string, d: { type: DocType; title: string; expiresOn: string | null }, addedBy = 'Owner'): PetDoc | null {
  if (!d.title.trim()) return null;
  const doc2: PetDoc = { id: nextId(`d-${petId}`), petId, type: d.type, title: d.title.trim(), file: `demo-${d.title.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf`, issuedOn: TODAY_ISO, expiresOn: d.expiresOn, addedBy, links: [], demo: true };
  recordsStore.set((s) => ({ docs: [...s.docs, doc2] }));
  return doc2;
}
export const deleteDocument = (id: string) => recordsStore.set((s) => ({ docs: s.docs.filter((d) => d.id !== id) }));
/** A share link that expires after `days` (demo: nothing is uploaded and the link opens nothing). */
export function shareDocument(id: string, days = 7): SharedLink | null {
  if (!R().docs.some((d) => d.id === id)) return null;
  const exp = new Date(Date.parse(TODAY_ISO + 'T00:00:00Z') + days * DAY).toISOString().slice(0, 10);
  const link: SharedLink = { id: nextId('lnk'), expiresOn: exp };
  recordsStore.set((s) => ({ docs: s.docs.map((d) => (d.id === id ? { ...d, links: [...d.links, link] } : d)) }));
  return link;
}
export const demoLinkUrl = (linkId: string) => `https://demo.pawkeep.invalid/s/${linkId}`;
/** Renews the license in the demo (owner finished the checklist). Blocked without a current rabies vaccine. */
export function renewLicence(petId: string): boolean {
  const l = licenceOf(petId);
  if (!l || (l.requiresRabies && !rabiesCurrent(petId))) return false;
  const next = `${Number(l.expiresOn.slice(0, 4)) + 1}${l.expiresOn.slice(4)}`;
  recordsStore.set((s) => ({ licenses: s.licenses.map((x) => (x.petId === petId ? { ...x, issuedOn: TODAY_ISO, expiresOn: next } : x)) }));
  return true;
}

/** Admin staff pages: the "Documents" and "Background check" labels come from the credential store, so Ops reviews show everywhere. */
export function staffCheckLabel(staffId: string, which: 'docs' | 'background', fallback: string): string {
  const cs = credentialsFor(staffId).filter((c) => (which === 'background' ? c.kind === 'background' : c.kind !== 'background'));
  if (!cs.length) return fallback;
  const worst = worstOf(cs.map(credDisplay));
  return worst === 'expiring' ? 'Expires soon' : CRED_LABEL[worst];
}
