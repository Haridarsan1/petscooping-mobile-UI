import { shiftText } from './today';
import { createStore } from './createStore';
import { logEvent } from './timeline';
import { pushNotif } from './notifFeed';

/**
 * Pepper's weekly wellness check-in: simple choices, no medical advice, no scores that judge. The answers
 * go on the pet's timeline and are visible to the Care Coordinator.
 */
export const QUESTIONS = [
  { id: 'mobility', title: 'Moving around', options: ['Moving easily', 'A bit stiff today', 'Finding it hard'] },
  { id: 'appetite', title: 'Eating', options: ['Eating as usual', 'Eating a little less', 'Not interested in food'] },
  { id: 'sleep', title: 'Sleep and rest', options: ['Resting well', 'A bit restless', 'Struggling to settle'] },
  { id: 'comfort', title: 'Comfort', options: ['Seems comfortable', 'Sometimes uncomfortable', 'Often uncomfortable'] },
] as const;
export type QId = (typeof QUESTIONS)[number]['id'];
export const WORRY_NOTE = 'If you’re worried, message the care team or your vet. This check-in is not medical advice.';

export type Checkin = { id: string; household: string; petId: string; petName: string; week: string; answers: Record<QId, number>; flagged: boolean };
export const wellnessStore = createStore<{ entries: Checkin[] }>({ entries: [] });
export const resetWellness = () => wellnessStore.set({ entries: [] });
export const entriesFor = (petId: string) => wellnessStore.get().entries.filter((e) => e.petId === petId);
export const useWellness = () => wellnessStore.use().entries;

/** A "worth a call" flag is raised when any answer is the last option: it is for the care team, not a diagnosis. */
export function submitCheckin(household: string, petId: string, petName: string, answers: Record<QId, number>): Checkin {
  const flagged = QUESTIONS.some((q) => answers[q.id] === q.options.length - 1);
  const entry: Checkin = { id: `wc-${wellnessStore.get().entries.length + 1}`, household, petId, petName, week: shiftText('Week of Nov 23'), answers, flagged };
  wellnessStore.set((s) => ({ entries: [entry, ...s.entries] }));
  const summary = QUESTIONS.map((q) => `${q.title.toLowerCase()}: ${q.options[answers[q.id]].toLowerCase()}`).join('; ');
  logEvent({ household, petId, actor: `${petName}’s owner`, kind: 'wellness', text: `Weekly check-in · ${summary}.${flagged ? ' Flagged for a gentle call.' : ''}` });
  if (flagged) {
    pushNotif({ id: `wc-flag-${entry.id}`, pet: petId, household: household as 'lee', group: 'Today', title: 'Thanks for the check-in', body: `Your Care Coordinator has seen it and will reach out gently. ${WORRY_NOTE}`, kind: 'chat', href: '/chat', category: 'message' });
  }
  return entry;
}
