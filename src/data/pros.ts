import { createStore } from './createStore';
import { Credential, credDisplay, credentialsFor, daysUntil, isVerifiedStaff, recordsStore, staffVerification } from './petRecords';
import { scheduleStore } from './schedule';
import { STAFF, Staff, StaffId, staffById } from './staff';
import { TODAY_ISO, addIsoDays } from './today';

/**
 * Pro profiles: the checks a Pro passed (ID, background check, license or certificates, insurance, skills check), each
 * with a date, plus rating and visit count. All DEMO data: no real lookups. Staff appear as IDs, never invented names.
 * Groomers and trainers show certificates (voluntary); vets show a state veterinary license.
 */
export type CheckId = 'id' | 'background' | 'license' | 'insurance' | 'skills';
export type CheckState = 'passed' | 'pending' | 'missing';
export type ProCheck = { id: CheckId; label: string; state: CheckState; /** ISO day the check passed (or was submitted) */ on: string | null; /** ISO day the document runs out, when it does */ expiresOn: string | null; detail: string };

export const CHECK_ORDER: CheckId[] = ['id', 'background', 'license', 'insurance', 'skills'];
export const CHECKS_NOTE = 'Demo verification: no real ID, screening or license service is contacted.';

/** "A7", "T1", "V3" from a staff id like pro-a07. */
export const proInitials = (id: string): string => {
  const [, tail = id] = id.split('-');
  return `${tail.charAt(0).toUpperCase()}${Number(tail.slice(1)) || ''}`;
};

export function licenseLabel(role: string): string {
  return role === 'Independent vet' ? 'State veterinary license' : 'Certificates (voluntary)';
}

const daysAgo = (n: number) => addIsoDays(TODAY_ISO, -n);
const inDays = (n: number) => addIsoDays(TODAY_ISO, n);

function seedChecks(id: StaffId): ProCheck[] {
  const s = staffById(id)!;
  const i = STAFF.indexOf(s);
  const passed = s.docs === 'Verified' || s.docs === 'Expires soon';
  const bg = s.background === 'Verified';
  const mk = (cid: CheckId, label: string, ok: boolean, ago: number, expiresIn: number | null, detail: string): ProCheck => ({
    id: cid, label, state: ok ? 'passed' : 'pending', on: ok ? daysAgo(ago) : null, expiresOn: ok && expiresIn !== null ? inDays(expiresIn) : null, detail,
  });
  return [
    mk('id', 'ID and selfie match', bg, 300 - i * 20, null, 'Photo ID matched to a live selfie (demo).'),
    mk('background', 'Background check', bg, 290 - i * 20, 365 + 60 - i * 40, 'Criminal and sex-offender screening (demo).'),
    mk('license', licenseLabel(s.role), passed, 280 - i * 20, s.docs === 'Expires soon' ? 24 : 420 - i * 30, s.role === 'Independent vet' ? 'Texas license number checked (demo).' : 'Certificates reviewed by Operations (demo).'),
    mk('insurance', 'Liability insurance', passed, 270 - i * 20, id === 'pro-b02' ? 26 : 300 - i * 25, 'Certificate of insurance on file (demo).'),
    mk('skills', 'Skills check', passed, 260 - i * 20, null, 'Live skills check with a PawKeep lead (demo).'),
  ];
}

type State = { overrides: Record<string, ProCheck[]>; applications: Record<string, Application> };
export const prosStore = createStore<State>({ overrides: {}, applications: {} });
export const resetPros = () => { prosStore.set({ overrides: {}, applications: {} }); restoreApplicants(); };
export const usePros = () => prosStore.use();

export const checksFor = (staffId: string): ProCheck[] => {
  const app = prosStore.get().applications[staffId];
  if (app) return applicationChecks(app);
  return prosStore.get().overrides[staffId] ?? (staffById(staffId) ? seedChecks(staffId as StaffId) : []);
};
export function setChecks(staffId: string, checks: ProCheck[]) { prosStore.set((s) => ({ overrides: { ...s.overrides, [staffId]: checks } })); }
export function passAllChecks(staffId: string, on = TODAY_ISO) {
  setChecks(staffId, checksFor(staffId).map((c) => ({ ...c, state: 'passed', on: c.on ?? on })));
}

/** The Verified badge: every check passed and no credential is expired, rejected or waiting for an update. */
export function isProVerified(staffId: string): boolean {
  const checks = checksFor(staffId);
  return checks.length > 0 && checks.every((c) => c.state === 'passed') && isVerifiedStaff(staffId);
}

/** Completed visits: a demo lifetime base (12 weeks of the weekly average) plus every visit finished in the schedule. */
export function visitCount(staffId: string): number {
  const s = staffById(staffId);
  const finished = scheduleStore.get().visits.filter((v) => v.proId === staffId && v.status === 'done').length;
  return (s ? s.weeklyVisits * 12 : 0) + finished;
}

export type ProSummary = { id: string; label: string; role: string; initials: string; rating: number; visits: number; verified: boolean; verification: string };
export function proSummary(staffId: string): ProSummary | null {
  const s = staffById(staffId);
  if (!s) return null;
  return { id: s.id, label: s.label, role: s.role, initials: proInitials(s.id), rating: s.rating, visits: visitCount(s.id), verified: isProVerified(s.id), verification: staffVerification(s.id) };
}

/* ----------------------------------------- applications ----------------------------------------- */
export type ApplyKind = 'groomer' | 'trainer' | 'vet';
export const APPLY_KINDS: [ApplyKind, string][] = [['groomer', 'Groomer'], ['trainer', 'Trainer'], ['vet', 'Vet']];
export type Application = {
  staffId: string; kind: ApplyKind | null; zip: string; experience: string; idDone: boolean; consent: boolean;
  licenseNo: string; certs: string[]; insuranceFile: string | null; insuranceExpires: string; skillsSlot: string | null; payoutLast4: string;
  submitted: boolean; live: boolean;
};
export const emptyApplication = (staffId: string): Application => ({
  staffId, kind: null, zip: '78704', experience: '', idDone: false, consent: false, licenseNo: '', certs: [], insuranceFile: null, insuranceExpires: '',
  skillsSlot: null, payoutLast4: '', submitted: false, live: false,
});
export const APPLY_STEPS: { n: number; id: string; label: string }[] = [
  { n: 1, id: 'application', label: 'Application' }, { n: 2, id: 'id', label: 'ID and selfie' }, { n: 3, id: 'consent', label: 'Background check' },
  { n: 4, id: 'license', label: 'License or certificates' }, { n: 5, id: 'insurance', label: 'Insurance' }, { n: 6, id: 'skills', label: 'Skills check' },
  { n: 7, id: 'payout', label: 'Payout setup' }, { n: 8, id: 'live', label: 'Go live' },
];
export const SKILLS_SLOTS = ['Mon 10:00 AM', 'Tue 2:00 PM', 'Thu 11:00 AM'];
const isoValid = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`));
export const licenseOk = (n: string) => /^[A-Za-z0-9-]{4,20}$/.test(n.trim());
export const insuranceDateOk = (s: string) => isoValid(s) && s > TODAY_ISO;

/** Is step n (1 to 7) complete? Step 8 is done once the Pro is live. */
export function stepDone(a: Application, n: number): boolean {
  switch (n) {
    case 1: return !!a.kind && /^\d{5}$/.test(a.zip) && a.experience.trim().length > 0;
    case 2: return a.idDone;
    case 3: return a.consent;
    case 4: return a.kind === 'vet' ? licenseOk(a.licenseNo) : a.certs.length > 0;
    case 5: return !!a.insuranceFile && insuranceDateOk(a.insuranceExpires);
    case 6: return !!a.skillsSlot;
    case 7: return /^\d{4}$/.test(a.payoutLast4);
    default: return a.live;
  }
}
/** First step not done yet (1 to 8). */
export function currentStep(a: Application): number {
  const first = APPLY_STEPS.find((s) => !stepDone(a, s.n))?.n ?? 8;
  return first === 8 && !a.submitted && !a.live ? 7 : first; // all seven filled in: the last thing to do is submit
}
export const readyToSubmit = (a: Application) => [1, 2, 3, 4, 5, 6, 7].every((n) => stepDone(a, n));

export const applicationOf = (staffId: string): Application | undefined => prosStore.get().applications[staffId];
export const useApplication = (staffId: string): Application => prosStore.use().applications[staffId] ?? emptyApplication(staffId);
export function updateApplication(staffId: string, patch: Partial<Application>) {
  prosStore.set((s) => ({ applications: { ...s.applications, [staffId]: { ...(s.applications[staffId] ?? emptyApplication(staffId)), ...patch } } }));
}

const credIds = (staffId: string) => ({ bg: `c-${staffId}-bg`, lic: `c-${staffId}-lic` });
const credsOf = (a: Application) => credentialsFor(a.staffId);
const allApproved = (a: Application) => a.submitted && credsOf(a).length >= 2 && credsOf(a).every((c) => c.review === 'verified');

/** The five checks for an applicant: each one follows the review of the documents they submitted. */
function applicationChecks(a: Application): ProCheck[] {
  const approved = allApproved(a);
  const stateOf = (done: boolean): CheckState => (!done ? 'missing' : approved ? 'passed' : 'pending');
  const lic = credsOf(a).find((c) => c.id === credIds(a.staffId).lic);
  const bg = credsOf(a).find((c) => c.id === credIds(a.staffId).bg);
  const from = (c: Credential | undefined, done: boolean): CheckState => (!done ? 'missing' : c && credDisplay(c) !== 'pending' && c.review === 'verified' ? 'passed' : 'pending');
  const on = approved ? TODAY_ISO : null;
  return [
    { id: 'id', label: 'ID and selfie match', state: stateOf(a.submitted && a.idDone), on, expiresOn: null, detail: 'Photo ID matched to a live selfie (demo).' },
    { id: 'background', label: 'Background check', state: from(bg, a.submitted && a.consent), on: bg?.review === 'verified' ? TODAY_ISO : null, expiresOn: bg?.expiresOn ?? null, detail: 'Criminal and sex-offender screening (demo).' },
    { id: 'license', label: licenseLabel(a.kind === 'vet' ? 'Independent vet' : 'Care Pro'), state: from(lic, a.submitted && stepDone(a, 4)), on: lic?.review === 'verified' ? TODAY_ISO : null, expiresOn: lic?.expiresOn ?? null, detail: a.kind === 'vet' ? 'Texas license number checked (demo).' : 'Certificates reviewed by Operations (demo).' },
    { id: 'insurance', label: 'Liability insurance', state: stateOf(a.submitted && stepDone(a, 5)), on, expiresOn: a.insuranceExpires || null, detail: 'Certificate of insurance on file (demo).' },
    { id: 'skills', label: 'Skills check', state: stateOf(a.submitted && !!a.skillsSlot), on, expiresOn: null, detail: a.skillsSlot ? `Live skills check booked: ${a.skillsSlot} (demo).` : 'Live skills check with a PawKeep lead (demo).' },
  ];
}

/** Sends the application to Operations: a background-check item and a license or certificate item join the verification queue. */
export function submitApplication(staffId: string): boolean {
  const a = applicationOf(staffId);
  if (!a || a.submitted || !readyToSubmit(a)) return false;
  const ids = credIds(staffId);
  const lic: Credential = a.kind === 'vet'
    ? { id: ids.lic, staffId, kind: 'vet-license', issuer: 'Demo State veterinary board', credential: 'State veterinary license', number: `DEMO-${a.licenseNo.trim().toUpperCase()}`, expiresOn: null, review: 'pending' }
    : { id: ids.lic, staffId, kind: 'trainer-cert', issuer: 'Certifying body (voluntary certification, demo)', credential: `Certificates · ${a.certs.join(', ')}`, number: 'DEMO-CERT-N01', expiresOn: null, review: 'pending' };
  const bg: Credential = { id: ids.bg, staffId, kind: 'background', issuer: 'Demo screening service', credential: 'Background check', number: 'DEMO-BG-N01', expiresOn: null, review: 'pending' };
  recordsStore.set((s) => ({ credentials: [...s.credentials.filter((c) => c.staffId !== staffId), bg, lic] }));
  updateApplication(staffId, { submitted: true });
  return true;
}

/** Operations approves the whole application at once (the same as approving each item in the queue). */
export function approveApplication(staffId: string, by: string): boolean {
  const a = applicationOf(staffId);
  if (!a?.submitted) return false;
  recordsStore.set((s) => ({ credentials: s.credentials.map((c) => (c.staffId === staffId ? { ...c, review: 'verified', reason: undefined, reviewedBy: by, expiresOn: c.expiresOn ?? addIsoDays(TODAY_ISO, 365) } : c)) }));
  return true;
}
export const submittedApplications = (): Application[] => Object.values(prosStore.get().applications).filter((a) => a.submitted);

/* -------------------------------------------- go live -------------------------------------------- */
const SERVICES_OF: Record<ApplyKind, { role: Staff['role']; services: Staff['services'] }> = {
  groomer: { role: 'Care Pro', services: ['groom'] }, trainer: { role: 'Trainer', services: ['train'] }, vet: { role: 'Independent vet', services: ['vet'] },
};
const APPLICANT_ID = 'pro-n01';
const applicantDefaults = (): Partial<Staff> => ({ role: 'Care Pro', services: [], areas: ['78704'], org: 'Applicant (demo)', docs: 'Pending', background: 'Pending' });
function restoreApplicants() { const s = staffById(APPLICANT_ID); if (s) Object.assign(s, applicantDefaults()); }

/** Go live: allowed only once Operations has verified every check. The Pro then appears in Book for their service and ZIP. */
export function goLive(staffId: string): boolean {
  const a = applicationOf(staffId);
  const s = staffById(staffId);
  if (!a || !s || !a.kind || !isProVerified(staffId) || a.live) return false;
  Object.assign(s, { ...SERVICES_OF[a.kind], areas: [a.zip], org: 'PawKeep', docs: 'Verified', background: 'Verified' } satisfies Partial<Staff>);
  updateApplication(staffId, { live: true });
  return true;
}

/* ---------------------------------------- expiry reminders ---------------------------------------- */
export const REMINDER_DAYS = 30;
export type Reminder = { id: string; staffId: string; label: string; expiresOn: string; days: number };
/** Credentials and insurance that run out within 30 days (or already have). Pass a staff id for one Pro's banner, or none for Admin's alert. */
export function remindersFor(staffId?: string): Reminder[] {
  const out: Reminder[] = [];
  for (const c of recordsStore.get().credentials) {
    if (staffId && c.staffId !== staffId) continue;
    if (c.review !== 'verified' || !c.expiresOn) continue;
    const days = daysUntil(c.expiresOn);
    if (days <= REMINDER_DAYS) out.push({ id: c.id, staffId: c.staffId, label: c.credential, expiresOn: c.expiresOn, days });
  }
  for (const s of staffId ? [staffById(staffId)].filter(Boolean) as Staff[] : STAFF) {
    const ins = checksFor(s.id).find((c) => c.id === 'insurance');
    if (ins?.state !== 'passed' || !ins.expiresOn) continue;
    const days = daysUntil(ins.expiresOn);
    if (days <= REMINDER_DAYS) out.push({ id: `ins-${s.id}`, staffId: s.id, label: 'Liability insurance', expiresOn: ins.expiresOn, days });
  }
  return out.sort((a, b) => a.days - b.days);
}
export const reminderText = (r: Reminder) => (r.days < 0 ? `${r.label} expired ${-r.days} day${r.days === -1 ? '' : 's'} ago` : r.days === 0 ? `${r.label} expires today` : `${r.label} expires in ${r.days} day${r.days === 1 ? '' : 's'}`);
