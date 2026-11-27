import { createStore } from './createStore';
import { ROUTE_STOPS, StopDef } from './proContent';

export type ReportedIssue = { id: number; stopId: string; label: string; household: string };

/** Care Pro day state: route status, completed stops, reported issues and a log of access-code views. */
export const proStore = createStore<{
  onRoute: boolean;
  completed: Record<string, boolean>;
  issues: ReportedIssue[];
  accessLog: { stopId: string; label: string }[];
}>({
  onRoute: true,
  // Stop 1 is already complete in the demo day.
  completed: { s1: true },
  issues: [],
  accessLog: [],
});

export type StopStatus = 'done' | 'next' | 'up';

export function stopStatuses(completed: Record<string, boolean>): Record<string, StopStatus> {
  const out: Record<string, StopStatus> = {};
  let nextFound = false;
  for (const s of ROUTE_STOPS) {
    if (completed[s.id]) out[s.id] = 'done';
    else if (!nextFound) {
      out[s.id] = 'next';
      nextFound = true;
    } else out[s.id] = 'up';
  }
  return out;
}

export const findStop = (id: string): StopDef | undefined => ROUTE_STOPS.find((s) => s.id === id);

export function nextStopAfter(id: string): StopDef | undefined {
  const i = ROUTE_STOPS.findIndex((s) => s.id === id);
  return ROUTE_STOPS.slice(i + 1).find((s) => !proStore.get().completed[s.id]);
}
