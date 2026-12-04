import { clockStore, formatMinutes, resetClock } from './clockStore';
import { completeVisit, startDay, thankPro, proOpsStore, toggleSupply, SUPPLIES } from './proOps';
import { proStore } from './proStore';
import { pushNotif } from './notifFeed';
import { getVisit, isToday, setStatus } from './schedule';
import { logEvent } from './timeline';
import { scheduleStore } from './schedule';
import { completeStop } from './moments';

/**
 * The shared demo clock. "Advance" moves the world forward for every role at once through the same stores
 * the screens already read: the Pro starts the route, Bella's visit goes on the way, arrives, completes
 * with a report, Maya says thanks, and the day is summarized. Starts at 8:30 AM on Friday, Nov 27.
 */
export type ClockStep = { id: string; at: number; label: string; story: string; apply: () => void };
const m = (h: number, min: number) => h * 60 + min;

export const CLOCK_STEPS: ClockStep[] = [
  {
    id: 'route', at: m(9, 0), label: 'Pros start their routes',
    story: 'Supplies are packed. Every customer on the route is told their Care Pro is on the way soon.',
    apply: () => {
      for (const it of SUPPLIES.pro.filter((x) => x.needed)) if (!proOpsStore.get().supplies[it.id]) toggleSupply(it.id);
      startDay('pro-a07');
      startDay('groomer-g02');
    },
  },
  {
    id: 'issue', at: m(9, 12), label: 'Nguyen visit done, open gate reported',
    story: 'Pro A-07 finishes the first stop and reports a gate that was open on arrival. The coordinator is already calling the owner.',
    apply: () => {
      completeStop('s1');
      proStore.set((s) => ({ issues: s.issues.some((i) => i.stopId === 's1') ? s.issues : [...s.issues, { id: 1, stopId: 's1', label: 'Gate open on arrival', household: 'Nguyen' }] }));
    },
  },
  {
    id: 'onway', at: m(10, 22), label: 'Bella’s visit: on the way',
    story: 'Pro A-07 leaves for the Rivera home. Maya sees “about 8 minutes away”.',
    apply: () => setStatus('s2', 'onway'),
  },
  {
    id: 'arrived', at: m(10, 31), label: 'Bella’s visit: arrived',
    story: 'Checked in at the address, which unlocks the gate note and logs the view.',
    apply: () => {
      setStatus('s2', 'arrived');
      pushNotif({ id: 'clk-arrived', pet: 'bella', household: 'rivera', group: 'Today', title: 'Your Care Pro has arrived', body: 'Pro A-07 checked in at your home. Bella’s yard visit has started.', kind: 'van', href: '/visits/v_001', ring: true, category: 'visit' });
    },
  },
  {
    id: 'done', at: m(10, 52), label: 'Bella’s visit completed, report sent',
    story: 'Photos and notes are in the report card, and the visit becomes Completed for Maya.',
    apply: () => { completeVisit('s2'); },
  },
  {
    id: 'thanks', at: m(11, 30), label: 'Maya says thank you',
    story: 'Maya sends a thank-you reaction. It lands in the Pro’s end-of-day summary.',
    apply: () => thankPro('v_001', 'heart', 'Love it'),
  },
  {
    id: 'evening', at: m(18, 0), label: 'Evening summary',
    story: 'The rest of the day’s visits are done. Pro A-07 sees the end-of-day summary and tomorrow’s first stop.',
    apply: () => {
      for (const v of scheduleStore.get().visits.filter((x) => isToday(x.date) && x.status !== 'done')) {
        if (v.id === 's2') continue;
        if (v.proId === 'pro-a07' || v.proId === 'groomer-g02') completeStop(v.id);
        else setStatus(v.id, 'done');
      }
      logEvent({ household: 'rivera', petId: 'bella', actor: 'Care team', kind: 'visit', text: 'Evening summary: all of today’s visits are done.' });
    },
  },
];

export const clockInfo = () => {
  const { minutes, step } = clockStore.get();
  return { time: formatMinutes(minutes), step, total: CLOCK_STEPS.length, next: CLOCK_STEPS[step] ?? null, finished: step >= CLOCK_STEPS.length };
};

/** Runs the next step: sets the demo time and applies its effects across every role. Returns the step, or null at the end of the day. */
export function advanceClock(): ClockStep | null {
  const { step } = clockStore.get();
  const next = CLOCK_STEPS[step];
  if (!next) return null;
  clockStore.set({ minutes: next.at, step: step + 1 });
  next.apply();
  return next;
}
/** Advances until `count` steps have run (never goes backwards). */
export function advanceTo(count: number) {
  while (clockStore.get().step < Math.min(count, CLOCK_STEPS.length)) advanceClock();
}
export const resetDay = resetClock;
export const stepIndex = (id: string) => CLOCK_STEPS.findIndex((s) => s.id === id);
void getVisit;
