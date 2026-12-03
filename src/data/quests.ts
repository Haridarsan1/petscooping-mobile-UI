import { createStore } from './createStore';
import { TODAY } from './schedule';

/**
 * Daily quests: three small goals a day, each from a real action in the app. Demo data only; no money rewards.
 * Finishing all three awards the "Quest day" passport stamp.
 */
export type QuestId = 'lesson' | 'play' | 'report' | 'medicine';
export type QuestDef = { id: QuestId; title: string; goal: number; unit: string; where: string; href: string };

export const QUESTS: Record<QuestId, QuestDef> = {
  lesson: { id: 'lesson', title: 'Finish a lesson', goal: 1, unit: 'lesson', where: 'Care', href: '/care' },
  play: { id: 'play', title: 'Log some play time', goal: 1, unit: 'log', where: 'Home', href: '/care/do/play' },
  report: { id: 'report', title: 'Open today’s visit report', goal: 1, unit: 'report', where: 'Visits', href: '/visits' },
  medicine: { id: 'medicine', title: 'Give a medicine', goal: 1, unit: 'dose', where: 'Health', href: '/health' },
};

const SETS: QuestId[][] = [['lesson', 'play', 'medicine'], ['lesson', 'play', 'report']];
/** The three quests for a day (alternates so the list changes day to day). */
export const questsForDay = (d: number): QuestDef[] => SETS[d % 2].map((id) => QUESTS[id]);

type State = { progress: Partial<Record<QuestId, number>>; celebrated: boolean };
const initial = (): State => ({ progress: {}, celebrated: false });
export const questStore = createStore<State>(initial());
export const resetQuests = () => questStore.set(initial());
export const useQuests = () => questStore.use();

export const todaysQuests = () => questsForDay(TODAY.d);

/** Records an action (e.g. 15 minutes of play). Progress never exceeds the goal. */
export function questEvent(id: QuestId, amount = 1) {
  const def = QUESTS[id];
  questStore.set((s) => ({ progress: { ...s.progress, [id]: Math.min(def.goal, (s.progress[id] ?? 0) + amount) } }));
}

export const questProgress = (s: State, def: QuestDef) => Math.min(1, (s.progress[def.id] ?? 0) / def.goal);
export const allQuestsDone = (s: State = questStore.get()) => todaysQuests().every((q) => questProgress(s, q) >= 1);
export const questsDoneCount = (s: State = questStore.get()) => todaysQuests().filter((q) => questProgress(s, q) >= 1).length;
export const markQuestsCelebrated = () => questStore.set({ celebrated: true });

/** Pet level from earned passport stamps: Level 1 at the start, one more for every two stamps. */
export const LEVEL_NAMES = ['Newcomer', 'Learner', 'Explorer', 'Adventurer', 'Champion'];
export function petLevel(earnedStamps: number): { level: number; name: string; next: number } {
  const level = 1 + Math.floor(earnedStamps / 2);
  return { level, name: LEVEL_NAMES[Math.min(LEVEL_NAMES.length - 1, level - 1)], next: 2 - (earnedStamps % 2) };
}
