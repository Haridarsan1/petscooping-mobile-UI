import { TODAY_ISO } from './today';
import { addDays, Change, Detail, Entry, Kind, Routine, slotsOf } from './careCore';

/**
 * Demo data for the care log: each pet's routine as its owner set it up, and two weeks of logs from the household
 * members, written so the demo day shows every state (done, late, skipped, not logged) and one pattern for the care team.
 * Generated from a fixed formula, so every run and every reset gives the same days. Demo only.
 */
export const SEED_TODAY = TODAY_ISO;

const set = (by: string, extra: Partial<Routine>): Routine => ({ graceMin: 60, setBy: by, setAt: 9 * 60, history: [{ at: 9 * 60, by, what: 'Set up the routine' }], ...extra });

/**
 * The default routine is small on purpose: meals only (medicine comes from the vet's record, not from here).
 * Walks, water, potty, litter, treats and grooming are opt-in ("Add more to track"), so a day shows a handful of
 * things, not a chore list.
 */
export const seedRoutines = (): Record<string, Routine> => ({
  bella: set('Maya', { feed: { food: 'Puppy kibble', amount: 0.75, unit: 'cups', times: ['07:00', '12:30', '18:00'] } }),
  milo: set('Maya', { feed: { food: 'Wet and dry cat food', amount: 0.5, unit: 'cans', times: ['07:00', '18:00'] } }),
  pepper: set('Ruth', { feed: { food: 'Senior kibble', amount: 1, unit: 'cups', times: ['07:30', '17:30'] } }),
});

const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; };
const WHO: Record<string, string[]> = { bella: ['Maya', 'Alex'], milo: ['Maya', 'Alex'], pepper: ['Ruth'] };

let n = 0;
const entry = (petId: string, kind: Kind, day: string, at: number, by: string, extra: Partial<Entry> & { detail?: Detail }): Entry => ({
  id: `e-seed-${++n}`, petId, kind, day, at, by, status: 'done', detail: {}, history: [{ at, by, what: 'Logged' }] as Change[], ...extra,
});

export function seedEntries(): Entry[] {
  n = 0;
  const routines = seedRoutines();
  const out: Entry[] = [];
  // the 13 days before today: mostly on time, now and then late, skipped or not logged
  for (let back = 13; back >= 1; back--) {
    const day = addDays(SEED_TODAY, -back);
    for (const petId of Object.keys(routines)) {
      for (const slot of slotsOf(routines[petId])) {
        const r = hash(`${petId}${day}${slot.id}`);
        const who = WHO[petId];
        const by = who[Math.floor(hash(`by${petId}${day}${slot.id}`) * who.length)];
        const base = slot.minutes ?? 9 * 60;
        if (r > 0.97) continue; // never logged
        if (r > 0.93) { out.push(entry(petId, slot.kind, day, base + 20, by, { slot: slot.id, status: 'skipped', reason: 'Not home' })); continue; }
        const late = r > 0.86;
        const at = base + (late ? 95 + Math.floor(hash(`l${slot.id}${day}`) * 40) : Math.floor(hash(`t${slot.id}${day}`) * 35));
        const detail: Detail = {};
        if (slot.kind === 'feed') { const e = hash(`e${petId}${day}${slot.id}`); detail.eaten = e < 0.78 ? 'all' : 'some'; }
        if (slot.kind === 'walk') { detail.minutes = 15 + Math.floor(hash(`w${petId}${day}${slot.id}`) * 20); }
        if (slot.kind === 'potty') { const p = hash(`p${day}${slot.id}`); detail.potty = p < 0.8 ? 'outside' : p < 0.92 ? 'inside' : 'accident'; }
        if (slot.kind === 'litter') detail.litter = 'normal';
        out.push(entry(petId, slot.kind, day, at, by, { slot: slot.id, detail }));
      }
    }
  }
  // Pepper's owner noted drinking more on the two days before today: a pattern the app only passes to the care team
  for (const day of [addDays(SEED_TODAY, -2), addDays(SEED_TODAY, -1)]) {
    const e = out.find((x) => x.petId === 'pepper' && x.day === day && x.kind === 'water');
    if (e) e.detail = { ...e.detail, drinking: 'more' };
    else out.push(entry('pepper', 'water', day, 7 * 60 + 40, 'Ruth', { detail: { drinking: 'more' } }));
  }
  // yesterday's medicine, matching the vet's dose record
  out.push(entry('pepper', 'med', addDays(SEED_TODAY, -1), 7 * 60 + 45, 'Ruth', { detail: { medId: 'm-pepper-joint' } }));

  // the demo day, as of 8:30 AM
  const T = SEED_TODAY;
  out.push(
    entry('bella', 'feed', T, 7 * 60 + 42, 'Alex', { slot: 'feed@07:00', detail: { eaten: 'all' } }),
    entry('milo', 'feed', T, 8 * 60 + 20, 'Maya', { slot: 'feed@07:00', detail: { eaten: 'some' } }),
    entry('pepper', 'feed', T, 7 * 60 + 35, 'Ruth', { slot: 'feed@07:30', detail: { eaten: 'all' } }),
  );
  return out;
}
