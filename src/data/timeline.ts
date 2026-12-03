import { clockLabel } from './clockStore';
import { createStore } from './createStore';
import { TODAY_LABEL } from './today';

/** A log of everything that happened for a household, shown on the admin customer page and pet timelines. */
export type TLKind = 'visit' | 'health' | 'lesson' | 'chat' | 'ops' | 'care' | 'weather' | 'request' | 'wellness';
export type TLEvent = { id: string; household: string; petId?: string; at: string; actor: string; text: string; kind: TLKind };

export const timelineStore = createStore<{ events: TLEvent[] }>({ events: [] });
export const resetTimeline = () => timelineStore.set({ events: [] });

export function logEvent(e: { household: string; petId?: string; actor: string; text: string; kind: TLKind; at?: string }) {
  const ev: TLEvent = { ...e, at: e.at ?? `${TODAY_LABEL} · ${clockLabel()}`, id: `tl-${timelineStore.get().events.length + 1}` };
  timelineStore.set((s) => ({ events: [ev, ...s.events] }));
  return ev;
}
export const eventsFor = (household: string) => timelineStore.get().events.filter((e) => e.household === household);
export const eventsForPet = (petId: string) => timelineStore.get().events.filter((e) => e.petId === petId);
export const useTimeline = () => timelineStore.use().events;
