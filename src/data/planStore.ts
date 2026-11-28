import { useSyncExternalStore } from 'react';
import { DEFAULT_PLAN, PlanInput } from '../pricing';
import { createStore } from './createStore';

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

/**
 * Which household pets are left OUT of a service (by pet id). Default is none, so new pets are included.
 * The plan itself only stores counts (see yardDogs / litterCats / groomPets on PlanInput).
 */
export const assignStore = createStore<{ excluded: Record<string, string[]> }>({ excluded: {} });
