import { shiftText } from './today';
import { HOUSEHOLD_PETS } from './accounts';
import { createStore } from './createStore';
import { pushNotif } from './notifFeed';
import { logEvent } from './timeline';
import { householdOfPet, petName } from './petRecords';

/**
 * Training plan per dog: goals, milestones with progress, owner practice clips with timestamped feedback comments
 * (demo placeholders, no real video) and graduating a milestone, which gives the owner a stamp. Demo data.
 */
export type Milestone = { id: string; petId: string; title: string; steps: number; done: number; graduated: boolean };
export type ClipComment = { id: string; at: string; text: string; by: string };
export type Clip = { id: string; petId: string; title: string; length: string; on: string; comments: ClipComment[] };
type State = { goals: Record<string, string[]>; milestones: Milestone[]; clips: Clip[]; seq: number };

const seed = (): State => ({
  goals: { bella: ['Sit on cue, 3 seconds', 'Walk on a loose leash for a block', 'Settle on a mat'], pepper: ['Gentle play for five minutes', 'Calm greeting at the door'] },
  milestones: [
    { id: 'tm-bella-sit', petId: 'bella', title: 'Sit on cue', steps: 5, done: 4, graduated: false },
    { id: 'tm-bella-leash', petId: 'bella', title: 'Loose-leash walking', steps: 6, done: 2, graduated: false },
    { id: 'tm-bella-mat', petId: 'bella', title: 'Settle on a mat', steps: 4, done: 1, graduated: false },
    { id: 'tm-pepper-play', petId: 'pepper', title: 'Gentle play', steps: 3, done: 2, graduated: false },
  ],
  clips: [{ id: 'clip-bella-1', petId: 'bella', title: 'Sit practice, evening', length: '0:24', on: shiftText('Nov 26'), comments: [{ id: 'cc-1', at: '0:08', text: 'Lovely quick reward right there.', by: 'Trainer T-01' }] }],
  seq: 1,
});
export const trainingStore = createStore<State>(seed());
export const resetTraining = () => trainingStore.set(seed());
export const useTraining = () => trainingStore.use();
const nid = (p: string) => { const n = trainingStore.get().seq; trainingStore.set({ seq: n + 1 }); return `${p}-${n}`; };

export const dogsWithPlans = () => Object.keys(trainingStore.get().goals);
export const goalsOf = (petId: string) => trainingStore.get().goals[petId] ?? [];
export const milestonesOf = (petId: string) => trainingStore.get().milestones.filter((m) => m.petId === petId);
export const clipsOf = (petId: string) => trainingStore.get().clips.filter((c) => c.petId === petId);
export const progressOf = (m: Milestone) => m.done / m.steps;
export const householdDogs = (h: keyof typeof HOUSEHOLD_PETS) => HOUSEHOLD_PETS[h].filter((p) => dogsWithPlans().includes(p));

export function addClip(petId: string, title: string): Clip | null {
  const t = title.trim();
  if (!t) return null;
  const clip: Clip = { id: nid('clip'), petId, title: t, length: '0:18', on: shiftText('Nov 27'), comments: [] };
  trainingStore.set((s) => ({ clips: [clip, ...s.clips] }));
  const h = householdOfPet(petId);
  if (h) logEvent({ household: h, petId, actor: `${petName(petId)}’s owner`, kind: 'lesson', text: `Practice clip shared with the trainer: ${t}.` });
  return clip;
}
/** Timestamped feedback from the trainer (m:ss). */
export function addClipComment(clipId: string, at: string, text: string, by = 'Trainer T-01'): boolean {
  const t = text.trim();
  if (!t || !/^\d{1,2}:\d{2}$/.test(at)) return false;
  const clip = trainingStore.get().clips.find((c) => c.id === clipId);
  if (!clip) return false;
  trainingStore.set((s) => ({ clips: s.clips.map((c) => (c.id === clipId ? { ...c, comments: [...c.comments, { id: nid('cc'), at, text: t, by }].sort((a, b) => a.at.localeCompare(b.at, undefined, { numeric: true })) } : c)) }));
  const h = householdOfPet(clip.petId);
  if (h) pushNotif({ id: `n-${clipId}-${at}`, pet: clip.petId, household: h, group: 'Today', title: `Feedback on ${clip.title}`, body: `${at} · ${t}`.slice(0, 90), kind: 'book', href: '/care/training', category: 'lesson' });
  return true;
}
export function advanceMilestone(id: string) {
  trainingStore.set((s) => ({ milestones: s.milestones.map((m) => (m.id === id && !m.graduated ? { ...m, done: Math.min(m.steps, m.done + 1) } : m)) }));
}
/** Graduating needs every step done. It puts a stamp on the owner's passport and sends one notification. */
export function graduateMilestone(id: string, by = 'Trainer T-01'): boolean {
  const m = trainingStore.get().milestones.find((x) => x.id === id);
  if (!m || m.graduated || m.done < m.steps) return false;
  trainingStore.set((s) => ({ milestones: s.milestones.map((x) => (x.id === id ? { ...x, graduated: true } : x)) }));
  const h = householdOfPet(m.petId);
  if (h) {
    pushNotif({ id: `n-grad-${id}`, pet: m.petId, household: h, group: 'Today', title: `${petName(m.petId)} graduated: ${m.title}`, body: 'A new stamp is in the passport. Well done!', kind: 'star', href: '/passport', ring: true, category: 'lesson' });
    logEvent({ household: h, petId: m.petId, actor: by, kind: 'lesson', text: `Milestone graduated: ${m.title}.` });
  }
  return true;
}
export const graduatedFor = (petId: string) => milestonesOf(petId).filter((m) => m.graduated);
