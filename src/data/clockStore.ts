import { createStore } from './createStore';

/**
 * Demo clock: the time of day in the demo (Friday, Nov 27). Dependency-free so any store can stamp events
 * with demo time. Advancing the world (visits, notifications) lives in demoClock.ts.
 */
export const DAY_START_MINUTES = 8 * 60 + 30;
export const clockStore = createStore<{ minutes: number; step: number }>({ minutes: DAY_START_MINUTES, step: 0 });
export const resetClock = () => clockStore.set({ minutes: DAY_START_MINUTES, step: 0 });

export function formatMinutes(m: number): string {
  const h24 = Math.floor(m / 60) % 24;
  const mm = m % 60;
  const h = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h}:${String(mm).padStart(2, '0')} ${h24 < 12 ? 'AM' : 'PM'}`;
}
/** "10:52 AM" in demo time. */
export const clockLabel = () => formatMinutes(clockStore.get().minutes);
export const useClock = () => clockStore.use();
export const greetingFor = (m: number) => (m < 12 * 60 ? 'Good morning' : m < 17 * 60 ? 'Good afternoon' : 'Good evening');
