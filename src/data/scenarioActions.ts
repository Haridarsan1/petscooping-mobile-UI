import { router } from 'expo-router';
import { demoMode, resetDemo } from './demoMode';
import { SCENARIOS, applyStep, endScenarioState, scenarioById, scenarioStore } from './scenarios';
import { switchAccount } from './session';
import { advanceClock } from './demoClock';
import { replace } from '../nav';

const open = (account: Parameters<typeof switchAccount>[0], route: string) => {
  switchAccount(account);
  replace(route);
};

/** Starts a scenario from a clean day: resets the demo, runs the setup, then enters step 1. */
export function startScenario(id: string) {
  const sc = scenarioById(id);
  if (!sc) return;
  resetDemo();
  demoMode.endTour();
  try {
    router.dismissAll();
  } catch {
    /* nothing to dismiss */
  }
  sc.start?.();
  scenarioStore.set({ active: id, step: 0 });
  const step = applyStep(id, 0);
  if (step) open(step.account, step.route);
}
export function nextScenarioStep() {
  const { active, step } = scenarioStore.get();
  const sc = scenarioById(active ?? '');
  if (!active || !sc) return;
  if (step >= sc.steps.length - 1) return exitScenario();
  scenarioStore.set({ step: step + 1 });
  const s = applyStep(active, step + 1);
  if (s) open(s.account, s.route);
}
export function prevScenarioStep() {
  const { active, step } = scenarioStore.get();
  const sc = scenarioById(active ?? '');
  if (!sc || step === 0) return;
  scenarioStore.set({ step: step - 1 });
  const s = sc.steps[step - 1];
  open(s.account, s.route); // going back only navigates; effects are not undone
}
export function exitScenario() {
  endScenarioState();
}
/** The "Advance" button in the clock panel. */
export const advanceDay = () => advanceClock();
export const scenarioList = SCENARIOS;
