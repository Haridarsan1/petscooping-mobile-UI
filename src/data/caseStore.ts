import { createStore } from './createStore';
import { logEvent } from './timeline';

/**
 * Farewell case workflow. Calm by design: no celebrations, no promotions. Each step the Care Coordinator
 * ticks updates the case and is shown on the owner's farewell screen.
 */
export const CASE_STEPS = [
  { id: 'assigned', label: 'Coordinator assigned', owner: 'A Care Coordinator is looking after Pepper’s care.' },
  { id: 'call', label: 'Call completed', owner: 'We spoke with you and listened to your wishes.' },
  { id: 'visit', label: 'Home visit arranged with an independent vet', owner: 'A home visit is arranged with an independent licensed veterinarian.' },
  { id: 'aftercare', label: 'Aftercare explained', owner: 'We explained the aftercare options, with no pressure.' },
  { id: 'plan', label: 'Plan changes confirmed by owner', owner: 'Your plan changes are confirmed. Nothing is cancelled without you.' },
  { id: 'memorial', label: 'Memorial offered', owner: 'A memory page is ready whenever you want it.' },
] as const;
export type CaseStepId = (typeof CASE_STEPS)[number]['id'];

export type FarewellCase = { id: string; household: string; petId: string; petName: string; done: Partial<Record<CaseStepId, boolean>>; opened: boolean };
const initial = (): { cases: FarewellCase[] } => ({
  cases: [{ id: 'case-pepper', household: 'lee', petId: 'pepper', petName: 'Pepper', opened: true, done: { assigned: true } }],
});
export const caseStore = createStore(initial());
export const resetCases = () => caseStore.set(initial());
export const caseFor = (petId: string) => caseStore.get().cases.find((c) => c.petId === petId);
export const useCases = () => caseStore.use().cases;
export const progress = (c: FarewellCase) => CASE_STEPS.filter((s) => c.done[s.id]).length;

export function setStep(caseId: string, step: CaseStepId, on: boolean, actor = 'Care Coordinator') {
  const c = caseStore.get().cases.find((x) => x.id === caseId);
  if (!c) return;
  caseStore.set((s) => ({ cases: s.cases.map((x) => (x.id === caseId ? { ...x, done: { ...x.done, [step]: on } } : x)) }));
  const label = CASE_STEPS.find((x) => x.id === step)!.label;
  logEvent({ household: c.household, petId: c.petId, actor, kind: 'care', text: `${on ? 'Done' : 'Reopened'}: ${label}.` });
}

/** Opens a case for a pet in a household (the coordinator's "Open farewell case" action). */
export function openCase(household: string, petId: string, petName: string, actor = 'Care Coordinator'): FarewellCase {
  const existing = caseFor(petId);
  if (existing) return existing;
  const c: FarewellCase = { id: `case-${petId}`, household, petId, petName, opened: true, done: { assigned: true } };
  caseStore.set((s) => ({ cases: [...s.cases, c] }));
  logEvent({ household, petId, actor, kind: 'care', text: 'Farewell case opened with care. A Care Coordinator is assigned.' });
  return c;
}
