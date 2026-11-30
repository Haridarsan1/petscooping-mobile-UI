import { router } from 'expo-router';
import { demoMode, resetDemo } from './demoMode';
import { getAccount, switchAccount } from './session';
import { TOUR_STEPS } from './tourSteps';
import { routeKey } from './presenterNotes';

const to = (path: string) => router.replace(path as never);

/** Reset, then return to the welcome screen with a clean navigation stack so screen-local state restarts. */
export function resetDemoAndGo() {
  resetDemo();
  try {
    router.dismissAll();
  } catch {
    /* nothing to dismiss */
  }
  to('/welcome');
}

export function goToTourStep(i: number) {
  const n = Math.max(0, Math.min(TOUR_STEPS.length - 1, i));
  const step = TOUR_STEPS[n];
  demoMode.setStep(n);
  // Role stops switch accounts through the session (no transition: the tour card is the guide).
  if (step.account && getAccount()?.id !== step.account) switchAccount(step.account);
  to(step.route);
}

export function startTour() {
  resetDemo();
  try {
    router.dismissAll();
  } catch {
    /* nothing to dismiss */
  }
  demoMode.startTour();
  to(TOUR_STEPS[0].route);
}

export function endTour() {
  demoMode.endTour();
}

/** Presenter "Next stop": the tour stop after the current screen (wraps to the first). */
export function nextStopFor(pathname: string): string {
  const key = routeKey(pathname);
  const i = TOUR_STEPS.findIndex((s) => routeKey(s.route) === key);
  return TOUR_STEPS[(i + 1) % TOUR_STEPS.length].route;
}

export const goNextStop = (pathname: string) => to(nextStopFor(pathname));
