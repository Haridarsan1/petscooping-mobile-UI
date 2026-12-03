import { useSyncExternalStore } from 'react';
import { DEFAULT_PLAN, PlanInput } from '../pricing';
import { HouseholdId } from './accounts';
import { createStore } from './createStore';
import { currentHouseholdId, sessionStore } from './session';

/**
 * In-memory plan selection shared by Plan builder, Checkout and Manage plan so every screen
 * reads the same numbers through the pricing engine. One plan per household: switching accounts
 * shows that household's plan. Replace with API-backed state later.
 */
/** Ruth Lee's seed plan: yard care, gentler grooming and home vet care for one senior dog. */
export const LEE_PLAN: PlanInput = { dogs: 1, cats: 0, yard: 1, litter: 0, groom: 1, vet: true, train: false };
/** Sam Carter's starter plan: yard care for one new puppy. Nothing is confirmed yet. */
export const CARTER_PLAN: PlanInput = { dogs: 1, cats: 0, yard: 1, litter: 0, groom: 0, vet: false, train: false };
const seed = (h: HouseholdId): PlanInput => (h === 'lee' ? { ...LEE_PLAN } : h === 'carter' ? { ...CARTER_PLAN } : { ...DEFAULT_PLAN });
let plans: Record<HouseholdId, PlanInput> = { rivera: seed('rivera'), lee: seed('lee'), carter: seed('carter') };
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export const planStore = {
  get: () => plans[currentHouseholdId()],
  /** A specific household's plan (the admin customer page reads other households). */
  getFor: (h: HouseholdId) => plans[h],
  /** Back to the seed plans (the default demonstration plan for Rivera). */
  reset() {
    plans = { rivera: seed('rivera'), lee: seed('lee'), carter: seed('carter') };
    emit();
  },
  set(patch: Partial<PlanInput>) {
    const h = currentHouseholdId();
    plans = { ...plans, [h]: { ...plans[h], ...patch } };
    emit();
  },
  subscribe(l: () => void) {
    listeners.add(l);
    // the shown plan also changes when another account (household) signs in
    const off = sessionStore.subscribe(l);
    return () => {
      listeners.delete(l);
      off();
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
