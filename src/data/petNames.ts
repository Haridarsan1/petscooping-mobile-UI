import { createStore } from './createStore';

/** Names the owner has changed in Edit pet, by pet id. Screens that only know an id (records, notifications) read it here. */
export const petNamesStore = createStore<{ names: Record<string, string> }>({ names: {} });
export const liveName = (petId: string): string | undefined => petNamesStore.get().names[petId];
export const setLiveName = (petId: string, name: string) => petNamesStore.set((s) => ({ names: { ...s.names, [petId]: name } }));
export const resetLiveNames = () => petNamesStore.set({ names: {} });
