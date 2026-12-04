import { healthHref } from './healthLinks';
import type { AccountId } from './accounts';
import { setFarewell } from './appState';
import { coordinatorReply } from './chatStore';
import { CLOCK_STEPS, advanceTo, stepIndex } from './demoClock';
import { createStore } from './createStore';
import { setStorm } from './moments';
import { reassign, scheduleStore } from './schedule';
import { QId, submitCheckin } from './wellness';
import { recordVaccine, resetRecords } from './petRecords';

/**
 * Guided scenario stories for the presenter. Each step switches to an account, opens a screen and applies
 * its effects through the shared stores (and the demo clock), so what the viewer sees is the real result.
 */
export type ScenarioStep = { title: string; body: string; account: AccountId; route: string; apply?: () => void };
export type Scenario = { id: string; name: string; blurb: string; steps: ScenarioStep[]; start?: () => void; end?: () => void };

const upTo = (id: string) => advanceTo(stepIndex(id) + 1);

export const SCENARIOS: Scenario[] = [
  {
    id: 'first-visit',
    name: 'Bella’s first visit',
    blurb: 'Ops assigns, the Care Pro completes, Maya sees the report.',
    // Bella's visit starts with Pro C-11 so Ops has something to assign.
    start: () => scheduleStore.set((s) => ({ visits: s.visits.map((v) => (v.id === 's2' ? { ...v, proId: 'pro-c11' as const } : v)) })),
    steps: [
      { title: 'Ops assigns the visit', body: 'In Schedule, the Operations admin puts Bella’s yard visit with Pro A-07. Maya gets one notification that her Care Pro changed.', account: 'admin', route: '/admin/schedule', apply: () => { reassign('s2', { proId: 'pro-a07', actor: 'Operations admin' }); } },
      { title: 'The Pro starts the route', body: 'Pro A-07 packs supplies and starts the route. Every customer on it is told their Care Pro is on the way soon.', account: 'pro-a07', route: '/pro', apply: () => upTo('route') },
      { title: 'On the way, then arrived', body: 'The visit goes on the way and then arrives. Maya’s Home follows each step, and quick messages reach her chat.', account: 'pro-a07', route: '/pro/visit/s2', apply: () => upTo('arrived') },
      { title: 'Completed with a report', body: 'Pro A-07 finishes the checklist and completes the visit. Photos and notes go into the report.', account: 'pro-a07', route: '/pro', apply: () => upTo('done') },
      { title: 'Maya sees the report', body: 'Maya’s visit is Completed with the report card and a notification. Her thank-you reaches the Pro’s end-of-day summary.', account: 'maya', route: '/visits/v_001', apply: () => upTo('thanks') },
    ],
  },
  {
    id: 'storm-day',
    name: 'Storm day',
    blurb: 'Ops storm mode, reschedules, one message per household, farewell excluded.',
    start: () => setFarewell('pepper', true),
    end: () => setFarewell('pepper', false),
    steps: [
      { title: 'Ops turns on storm mode', body: 'The Operations admin turns on Weather reschedule. The next yard visit of each household moves to the next free slot.', account: 'admin', route: '/admin', apply: () => setStorm(true) },
      { title: 'Visits move on the calendar', body: 'The Schedule shows the moved yard visits. Pepper’s household is in farewell mode, so its visit is left alone.', account: 'admin', route: '/admin/schedule' },
      { title: 'The Pro route follows', body: 'Pro A-07’s route reads the same schedule, so the moved visit leaves Monday’s route.', account: 'pro-a07', route: '/pro' },
      { title: 'Maya gets one message', body: 'Maya has exactly one notification and her visit list shows the new time.', account: 'maya', route: '/notifications' },
      { title: 'Farewell household excluded', body: 'Ruth, whose household is in farewell mode, gets no storm message. Quiet by design.', account: 'ruth', route: '/notifications' },
    ],
  },
  {
    id: 'senior-care',
    name: 'A senior dog’s care',
    blurb: 'Ruth’s check-in, the coordinator sees it, a gentle reply, a quiet farewell entry.',
    steps: [
      { title: 'Ruth does Pepper’s check-in', body: 'Four gentle questions about moving, eating, resting and comfort. No advice and no scores.', account: 'ruth', route: '/wellness', apply: () => { submitCheckin('lee', 'pepper', 'Pepper', { mobility: 1, appetite: 0, sleep: 1, comfort: 1 } as Record<QId, number>); } },
      { title: 'The coordinator sees it', body: 'The Care Coordinator finds the check-in on the Lee household’s timeline.', account: 'coordinator', route: '/admin/customers/lee' },
      { title: 'A gentle reply', body: 'The coordinator replies kindly and offers a short call. It posts as Care Coordinator.', account: 'coordinator', route: '/admin/inbox', apply: () => { coordinatorReply('lee', 'Thank you for the check-in, Ruth. Pepper sounds a little stiff this week. Would a short call this afternoon suit you?'); } },
      { title: 'Ruth reads the reply', body: 'The reply is in Ruth’s chat with an unread badge. Nothing is pushed at her.', account: 'ruth', route: '/chat' },
      { title: 'When you’re ready, we’re here', body: 'On Pepper’s profile there is a quiet line about farewell care, only when Ruth wants it. No celebrations, no offers.', account: 'ruth', route: '/pets' },
    ],
  },
];
export const VACCINE_DAY: Scenario = {
  id: 'vaccine-day',
  name: 'Vaccine day',
  blurb: 'The vet records rabies; the owner’s wallet, license check and Needs attention update; Ops compliance clears.',
  start: () => resetRecords(),
  steps: [
    { title: 'Before: rabies is open', body: 'Maya sees Bella’s rabies due and her license waiting on a current rabies vaccine in Needs attention.', account: 'maya', route: healthHref('bella', 'overview') },
    { title: 'The vet records rabies', body: 'Independent vet V-03 records Bella’s rabies vaccine with a lot number and the next due date. The certificate says DEMO · not valid.', account: 'vet-v03', route: '/pro/patient/bella', apply: () => { recordVaccine({ petId: 'bella', name: 'Rabies', product: 'DEMO Rabies product', lot: 'DEMO-LOT-9001', expiresOn: '2027-11-30', nextDue: '2027-11-27', by: 'vet-v03' }); } },
    { title: 'Maya’s wallet updates', body: 'Rabies is Up to date in Vaccines, the certificate is in Documents, and the license check no longer needs a rabies vaccine.', account: 'maya', route: healthHref('bella', 'vaccines') },
    { title: 'Needs attention shrinks', body: 'Home’s Needs attention list drops the rabies and license items for Bella.', account: 'maya', route: '/' },
    { title: 'Ops compliance clears', body: 'The Pet compliance report no longer lists Bella for expiring rabies or license.', account: 'admin', route: '/admin/reports' },
  ],
};
SCENARIOS.push(VACCINE_DAY);
export const scenarioById = (id: string) => SCENARIOS.find((s) => s.id === id);

export const scenarioStore = createStore<{ active: string | null; step: number }>({ active: null, step: 0 });
export const useScenario = () => scenarioStore.use();

/** Applies a step's effects (once, going forward) and returns it. */
export function applyStep(id: string, i: number): ScenarioStep | null {
  const sc = scenarioById(id);
  const step = sc?.steps[i];
  if (!sc || !step) return null;
  step.apply?.();
  return step;
}
export const endScenarioState = () => {
  const sc = scenarioById(scenarioStore.get().active ?? '');
  sc?.end?.();
  scenarioStore.set({ active: null, step: 0 });
};
void CLOCK_STEPS;
