import { createStore } from './createStore';
import { ROUTE_STOPS, StopDef } from './proContent';
import { stopById } from './routes';

export type ReportedIssue = { id: number; stopId: string; label: string; household: string };

/** Care Pro day state: route status, completed stops, reported issues and a log of access-code views. */
type ProState = {
  onRoute: boolean;
  completed: Record<string, boolean>;
  issues: ReportedIssue[];
  accessLog: { stopId: string; label: string }[];
};
/** Seed state; also used by the demo reset. The day starts at 8:30 AM with nothing completed; the demo clock moves it along. */
export const proInitial = (): ProState => ({ onRoute: false, completed: {}, issues: [], accessLog: [] });
export const proStore = createStore<ProState>(proInitial());

export type StopStatus = 'done' | 'next' | 'up';

export function stopStatuses(completed: Record<string, boolean>, stops: { id: string }[] = ROUTE_STOPS): Record<string, StopStatus> {
  const out: Record<string, StopStatus> = {};
  let nextFound = false;
  for (const s of stops) {
    if (completed[s.id]) out[s.id] = 'done';
    else if (!nextFound) {
      out[s.id] = 'next';
      nextFound = true;
    } else out[s.id] = 'up';
  }
  return out;
}

export const findStop = (id: string): StopDef | undefined => stopById(id);

export function nextStopAfter(id: string, stops: StopDef[] = ROUTE_STOPS): StopDef | undefined {
  const i = stops.findIndex((s) => s.id === id);
  return stops.slice(i + 1).find((s) => !proStore.get().completed[s.id]);
}
