import { createStore } from './createStore';

/** Which care-team member's profile sheet is open (one global sheet, opened from visits, chat and lessons). */
export const careTeamStore = createStore<{ staffId: string | null }>({ staffId: null });
export const openStaff = (staffId: string) => careTeamStore.set({ staffId });
export const closeStaff = () => careTeamStore.set({ staffId: null });
