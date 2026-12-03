import { HouseholdId } from './accounts';
import { Notif, NOTIFS, NOTIFS_LEE, NOTIFS_CARTER } from './appContent';
import { clockLabel, clockStore } from './clockStore';
import { createStore } from './createStore';
import { demoStateStore } from './demoState';

/** Dynamic notifications created by cross-role moments, newest first. Dependency-free so any store can post. */
export const feedStore = createStore<{ notifs: Notif[] }>({ notifs: [] });
export const resetFeed = () => feedStore.set({ notifs: [] });

/** Adds a notification once (the same id never twice). Time defaults to demo time. */
export function pushNotif(n: Omit<Notif, 'time'> & { time?: string }) {
  feedStore.set((s) => (s.notifs.some((x) => x.id === n.id) ? {} : { notifs: [{ ...n, time: n.time ?? clockLabel() } as Notif, ...s.notifs] }));
}

/** Seeded "Today" notifications only appear once the demo clock reaches their time. */
export function seedVisible(n: Notif, minutes: number): boolean {
  if (n.group !== 'Today') return true;
  const m = /^(\d{1,2}):(\d{2}) (AM|PM)$/.exec(n.time);
  if (!m) return true;
  const h = (Number(m[1]) % 12) + (m[3] === 'PM' ? 12 : 0);
  return h * 60 + Number(m[2]) <= minutes;
}
const seeded = (h: HouseholdId, minutes: number) => (h === 'lee' ? NOTIFS_LEE : h === 'carter' ? NOTIFS_CARTER : NOTIFS).filter((n) => seedVisible(n, minutes));

export function notifsFor(h: HouseholdId): Notif[] {
  return [...feedStore.get().notifs.filter((n) => n.household === h), ...seeded(h, clockStore.get().minutes)];
}
export const useNotifsFor = (h: HouseholdId): Notif[] => {
  const s = feedStore.use();
  if (demoStateStore.use().mode === 'empty') return [];
  const { minutes } = clockStore.use();
  return [...s.notifs.filter((n) => n.household === h), ...seeded(h, minutes)];
};
