import { useSyncExternalStore } from 'react';
import { DEFAULT_PLAN, PlanInput } from '../pricing';

/**
 * In-memory plan selection shared by Plan builder, Checkout and Manage plan so every screen
 * reads the same numbers through the pricing engine. Replace with API-backed state later.
 */
let plan: PlanInput = { ...DEFAULT_PLAN };
const listeners = new Set<() => void>();

export const planStore = {
  get: () => plan,
  set(patch: Partial<PlanInput>) {
    plan = { ...plan, ...patch };
    listeners.forEach((l) => l());
  },
  subscribe(l: () => void) {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
};

export function usePlan(): [PlanInput, (patch: Partial<PlanInput>) => void] {
  const p = useSyncExternalStore(planStore.subscribe, planStore.get, planStore.get);
  return [p, planStore.set];
}
