import type { HouseholdId } from './accounts';
import { Quote, SLOT_TIMES, Slot, bookVisit } from './booking';
import { createStore } from './createStore';
import { OpsVisit, VDate, minutesOf, sameDate, scheduleStore } from './schedule';
import { isProVerified } from './pros';
import { fmtMin } from './careCore';
import { addIsoDays, labelOfIso } from './today';

/**
 * Programs: a trainer or an independent vet creates a bundle of sessions ("Puppy basics · 6 sessions"). It goes to an
 * Operations review queue. Once approved it shows on the Pro's profile and under Book → Train (or Vet). Booking a program
 * creates its sessions on the shared schedule, and each session a Pro finishes advances the pet's progress. Demo data;
 * prices are what the Pro entered, labeled demo. Vet programs are provided by independent licensed veterinarians.
 */
export type ProgramKind = 'train' | 'vet';
export type ProgramStatus = 'review' | 'approved' | 'rejected';
export type Program = {
  id: string; proId: string; kind: ProgramKind; name: string; sessions: number; goals: string[]; price: number; audience: string;
  status: ProgramStatus; reason?: string; reviewedBy?: string;
};
type State = { programs: Program[]; seq: number };

const seed = (): State => ({
  programs: [
    { id: 'pg-puppy', proId: 'trainer-t01', kind: 'train', name: 'Puppy basics', sessions: 6, goals: ['Name response', 'Sit and down on cue', 'Calm leash walking'], price: 300, audience: 'Puppies under 6 months', status: 'approved', reviewedBy: 'Operations admin' },
    { id: 'pg-manners', proId: 'trainer-t01', kind: 'train', name: 'Polite greetings', sessions: 4, goals: ['Four paws on the floor', 'Settle on a mat'], price: 220, audience: 'Dogs that jump on visitors', status: 'review' },
    { id: 'pg-wellness', proId: 'vet-v03', kind: 'vet', name: 'New puppy wellness', sessions: 3, goals: ['First exam', 'Vaccine plan reviewed with you', 'Questions answered'], price: 180, audience: 'Puppies and kittens in their first year', status: 'approved', reviewedBy: 'Operations admin' },
  ],
  seq: 1,
});
export const programStore = createStore<State>(seed());
export const resetPrograms = () => programStore.set(seed());
export const usePrograms = () => programStore.use();

export const programById = (id: string | null | undefined) => programStore.get().programs.find((p) => p.id === id);
export const programsOf = (proId: string, approvedOnly = true) => programStore.get().programs.filter((p) => p.proId === proId && (!approvedOnly || p.status === 'approved'));
/** Approved programs under Book → Train or Vet, from Pros who are still verified. */
export const programsFor = (kind: ProgramKind) => programStore.get().programs.filter((p) => p.kind === kind && p.status === 'approved' && isProVerified(p.proId));
export const reviewQueue = () => programStore.get().programs.filter((p) => p.status === 'review');
export const perSession = (p: Program) => p.price / p.sessions;

export type ProgramInput = { proId: string; kind: ProgramKind; name: string; sessions: number; goals: string[]; price: number; audience: string };
/** A new program always starts in review. Returns the program, or the first thing that needs fixing. */
export function createProgram(i: ProgramInput): { ok: true; program: Program } | { ok: false; error: string } {
  const goals = i.goals.map((g) => g.trim()).filter(Boolean);
  if (!i.name.trim()) return { ok: false, error: 'Give the program a name.' };
  if (!Number.isInteger(i.sessions) || i.sessions < 1 || i.sessions > 12) return { ok: false, error: 'Sessions must be a whole number from 1 to 12.' };
  if (goals.length === 0) return { ok: false, error: 'Add at least one goal.' };
  if (!(i.price > 0)) return { ok: false, error: 'Enter a price above zero.' };
  if (!i.audience.trim()) return { ok: false, error: 'Say who it is for.' };
  const n = programStore.get().seq;
  const program: Program = { id: `pg-${n}`, proId: i.proId, kind: i.kind, name: i.name.trim(), sessions: i.sessions, goals, price: i.price, audience: i.audience.trim(), status: 'review' };
  programStore.set((s) => ({ programs: [...s.programs, program], seq: n + 1 }));
  return { ok: true, program };
}

/** Operations approves or rejects. A rejection needs a reason. */
export function reviewProgram(id: string, action: 'approve' | 'reject', by: string, reason = ''): boolean {
  const p = programById(id);
  if (!p || p.status !== 'review') return false;
  if (action === 'reject' && !reason.trim()) return false;
  programStore.set((s) => ({ programs: s.programs.map((x) => (x.id === id ? { ...x, status: action === 'approve' ? 'approved' : 'rejected', reason: action === 'reject' ? reason.trim() : undefined, reviewedBy: by } : x)) }));
  return true;
}

/* --------------------------------------------- booking --------------------------------------------- */
const vdate = (iso: string): VDate => ({ m: Number(iso.slice(5, 7)), d: Number(iso.slice(8, 10)) });

/** Weekly session slots, starting at the chosen first slot. A later week keeps the Pro and time, or the next free time that day. */
export function sessionSlots(p: Program, first: Slot, visits: OpsVisit[] = scheduleStore.get().visits): Slot[] {
  const out: Slot[] = [first];
  const taken = [...visits];
  const busy = (proId: string, date: VDate, time: string) => taken.some((v) => v.proId === proId && sameDate(v.date, date) && minutesOf(v.time) === minutesOf(time));
  for (let n = 1; n < p.sessions; n++) {
    const iso = addIsoDays(first.iso, 7 * n);
    const date = vdate(iso);
    const times = [first.time, ...SLOT_TIMES.filter((t) => t !== first.time)];
    const time = times.find((t) => !busy(first.proId, date, t)) ?? first.time;
    out.push({ id: `${iso}-${time}`, date, iso, dayLabel: labelOfIso(iso), time, label: fmtMin(minutesOf(time)), proId: first.proId });
  }
  return out;
}
export function bookProgram(i: { household: HouseholdId; petId: string; program: Program; first: Slot }): OpsVisit[] {
  const quote: Quote = { uses: 'addon', price: perSession(i.program), remaining: 0, allowance: 0, line: `Program · ${i.program.sessions} sessions` };
  return sessionSlots(i.program, i.first).map((slot, k) =>
    bookVisit({ household: i.household, petId: i.petId, service: i.program.kind, slot, quote, programId: i.program.id, sessionNo: k + 1, price: perSession(i.program) }));
}

export type ProgramProgress = { program: Program; done: number; booked: number; total: number };
/** Per pet: how many of each booked program's sessions are finished. Derived from the schedule, so a Pro finishing a session moves it. */
export function programProgress(petId: string, visits: OpsVisit[] = scheduleStore.get().visits): ProgramProgress[] {
  const ids = [...new Set(visits.filter((v) => v.petId === petId && v.booking?.programId).map((v) => v.booking!.programId!))];
  return ids.flatMap((id) => {
    const program = programById(id);
    if (!program) return [];
    const mine = visits.filter((v) => v.petId === petId && v.booking?.programId === id);
    return [{ program, done: mine.filter((v) => v.status === 'done').length, booked: mine.length, total: program.sessions }];
  });
}
