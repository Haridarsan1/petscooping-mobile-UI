import { createStore } from './createStore';
import { HOUSEHOLD_PETS } from './accounts';
import { currentHouseholdId } from './session';

/**
 * Which pet Home, Care and Health are showing. One choice per household, shared by the three tabs, so switching
 * on Home also switches Care and Health. A removed or unknown pet falls back to the household's first pet.
 */
const store = createStore<{ byHousehold: Record<string, string> }>({ byHousehold: {} });
export const resetSelectedPet = () => store.set({ byHousehold: {} });

/** The pet to show, given the pets the household has right now. */
export function pickPet(petIds: string[], household = currentHouseholdId()): string {
  const chosen = store.get().byHousehold[household];
  if (chosen && petIds.includes(chosen)) return chosen;
  return petIds[0] ?? HOUSEHOLD_PETS[household][0];
}
export const selectPet = (petId: string, household = currentHouseholdId()) => store.set((s) => ({ byHousehold: { ...s.byHousehold, [household]: petId } }));
export const useSelectedPetStore = () => store.use();
