import { createStore } from './createStore';
import { isVerifiedStaff, staffVerification } from './petRecords';
import { scheduleStore } from './schedule';
import { STAFF, StaffId, staffById } from './staff';
import { TODAY_ISO, addIsoDays } from './today';

/**
 * Pro profiles: the checks a Pro passed (ID, background check, license or certificates, insurance, skills check), each
 * with a date, plus rating and visit count. All DEMO data: no real lookups. Staff appear as IDs, never invented names.
 * Texas does not license groomers or trainers, so for them the fourth check is certificates; vets hold a state license.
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
  return role === 'Independent vet' ? 'State veterinary license' : role === 'Trainer' ? 'Certificates (voluntary)' : 'Certificates (not state-licensed in Texas)';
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
    mk('insurance', 'Liability insurance', passed, 270 - i * 20, 300 - i * 25, 'Certificate of insurance on file (demo).'),
    mk('skills', 'Skills check', passed, 260 - i * 20, null, 'Live skills check with a PawKeep lead (demo).'),
  ];
}

type State = { overrides: Record<string, ProCheck[]> };
export const prosStore = createStore<State>({ overrides: {} });
export const resetPros = () => prosStore.set({ overrides: {} });
export const usePros = () => prosStore.use();

export const checksFor = (staffId: string): ProCheck[] => prosStore.get().overrides[staffId] ?? (staffById(staffId) ? seedChecks(staffId as StaffId) : []);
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
