import type { AccountId } from './accounts';
import { createStore } from './createStore';
import type { BookableServiceId } from '../pricing/services';

/**
 * Care team directory. Staff appear as roles or IDs only. Ratings, counts and check statuses are DEMO data.
 * "Demo partner business" entries stand in for partner providers; the provider model is not decided.
 */
export type StaffId = 'pro-a07' | 'pro-b02' | 'pro-c11' | 'pro-n01' | 'groomer-g02' | 'trainer-t01' | 'vet-v03' | 'vet-v05';
export type StaffRole = 'Care Pro' | 'Groomer' | 'Trainer' | 'Independent vet';
export type CheckStatus = 'Verified' | 'Pending' | 'In review' | 'Expires soon';
export type Staff = {
  id: StaffId;
  label: string;
  role: StaffRole;
  services: BookableServiceId[];
  areas: string[];
  org: string;
  docs: CheckStatus;
  background: CheckStatus;
  weeklyVisits: number;
  rating: number;
  availability: [string, string][];
  accountId?: AccountId;
};

const WEEK = (hours: string, off: string[] = ['Sat', 'Sun']): [string, string][] =>
  ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => [d, off.includes(d) ? 'Off' : hours]);

export const STAFF: Staff[] = [
  { id: 'pro-a07', label: 'Pro A-07', role: 'Care Pro', services: ['yard', 'litter'], areas: ['78701', '78704'], org: 'PawKeep', docs: 'Verified', background: 'Verified', weeklyVisits: 26, rating: 4.9, availability: WEEK('8:00 – 4:00'), accountId: 'pro-a07' },
  { id: 'pro-b02', label: 'Pro B-02', role: 'Care Pro', services: ['litter'], areas: ['78701'], org: 'PawKeep', docs: 'Verified', background: 'Verified', weeklyVisits: 22, rating: 4.7, availability: WEEK('9:00 – 5:00', ['Sun']) },
  { id: 'groomer-g02', label: 'Groomer G-02', role: 'Groomer', services: ['groom'], areas: ['78701', '78704'], org: 'Independent groomer (demo)', docs: 'Verified', background: 'Verified', weeklyVisits: 16, rating: 4.8, availability: WEEK('9:00 – 5:00', ['Sun']), accountId: 'groomer-g02' },
  { id: 'pro-c11', label: 'Pro C-11', role: 'Care Pro', services: ['yard', 'litter'], areas: ['78704'], org: 'Demo partner business (A)', docs: 'Expires soon', background: 'Verified', weeklyVisits: 18, rating: 4.6, availability: WEEK('7:30 – 3:30') },
  { id: 'pro-n01', label: 'Pro N-01', role: 'Care Pro', services: [], areas: ['78704'], org: 'Applicant (demo)', docs: 'Pending', background: 'Pending', weeklyVisits: 0, rating: 0, availability: WEEK('9:00 – 5:00'), accountId: 'pro-n01' },
  { id: 'trainer-t01', label: 'Trainer T-01', role: 'Trainer', services: ['train'], areas: ['78701', '78704'], org: 'PawKeep', docs: 'Verified', background: 'Verified', weeklyVisits: 14, rating: 4.9, availability: WEEK('10:00 – 6:00', ['Sun']), accountId: 'trainer-t01' },
  { id: 'vet-v03', label: 'Independent vet V-03', role: 'Independent vet', services: ['vet'], areas: ['78701', '78704'], org: 'Independent veterinary practice (demo)', docs: 'Verified', background: 'Verified', weeklyVisits: 9, rating: 4.9, availability: WEEK('11:00 – 4:00'), accountId: 'vet-v03' },
  { id: 'vet-v05', label: 'Independent vet V-05', role: 'Independent vet', services: ['vet'], areas: ['78704'], org: 'Demo partner business (B)', docs: 'Pending', background: 'In review', weeklyVisits: 0, rating: 0, availability: WEEK('1:00 – 5:00', ['Sat', 'Sun']) },
];

export const staffById = (id: string) => STAFF.find((s) => s.id === id);
export const staffLabel = (id: string) => staffById(id)?.label ?? id;
export const canPerform = (id: string, service: BookableServiceId) => !!staffById(id)?.services.includes(service);

export type Invite = { id: string; email: string; role: StaffRole; note: string };
export const staffStore = createStore<{ invites: Invite[] }>({ invites: [] });
export const resetStaff = () => staffStore.set({ invites: [] });
export function inviteStaff(email: string, role: StaffRole): Invite {
  const inv: Invite = { id: `inv-${staffStore.get().invites.length + 1}`, email: email.trim(), role, note: 'Invite sent · demo' };
  staffStore.set((s) => ({ invites: [...s.invites, inv] }));
  return inv;
}
