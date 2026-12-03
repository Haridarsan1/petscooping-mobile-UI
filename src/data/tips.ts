import { createStore } from './createStore';
import { LESSONS } from './careContent';
import { TODAY } from './schedule';

/** Pip's tip on Home: one rotating tip from the lesson tips in careContent. Dismissing hides it until the demo resets. */
type State = { offset: number; dismissed: boolean };
export const tipStore = createStore<State>({ offset: 0, dismissed: false });
export const resetTips = () => tipStore.set({ offset: 0, dismissed: false });
export const dismissTip = () => tipStore.set({ dismissed: true });
export const nextTip = () => tipStore.set((s) => ({ offset: s.offset + 1 }));
export const useTipState = () => tipStore.use();

const LESSON_FOR: Record<string, string> = { rivera: 'sit', lee: 'gentle-play', carter: 'sit' };

/** The tip to show for a household (the list changes day to day and when the bubble is tapped). */
export function tipFor(householdId: string, offset = 0): { q: string; a: string } | null {
  const tips = LESSONS[LESSON_FOR[householdId] ?? 'sit']?.tips ?? [];
  if (!tips.length) return null;
  return tips[(TODAY.d + offset) % tips.length];
}
