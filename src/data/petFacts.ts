import { deepShift } from './today';

/** Demo weight history (lbs) and the birthday or adoption day for each pet. Demo data, one source for every screen. */
export const WEIGHT_HISTORY: Record<string, { label: string; lbs: number }[]> = deepShift({
  bella: [{ label: 'Oct 18', lbs: 31 }, { label: 'Nov 2', lbs: 38 }, { label: 'Nov 20', lbs: 44 }, { label: 'Nov 27', lbs: 48 }],
  milo: [{ label: 'Oct 18', lbs: 10.2 }, { label: 'Nov 2', lbs: 10.4 }, { label: 'Nov 20', lbs: 10.6 }, { label: 'Nov 27', lbs: 10.6 }],
  pepper: [{ label: 'Mar 2', lbs: 25.2 }, { label: 'Jun 9', lbs: 24.8 }, { label: 'Sep 14', lbs: 24.3 }, { label: 'Nov 27', lbs: 24 }],
});
export type Milestone = { title: string; body: string };
export const MILESTONES: Record<string, Milestone> = deepShift({
  bella: { title: 'Bella turns 1 in Feb 2027', body: 'A birthday stamp and card are waiting in her passport.' },
  milo: { title: 'Adoption day: Oct 18', body: 'Milo has been home with Maya for 40 days.' },
  pepper: { title: 'Pepper’s birthday is in March', body: 'We’ll keep it low-key: a soft stamp and a quiet note, only if you’d like.' },
});
