import { createStore } from './createStore';

/** Presenter toggle to show loading, error and empty states on data screens. */
export type ScreenState = 'normal' | 'loading' | 'error' | 'empty';
export const demoStateStore = createStore<{ mode: ScreenState }>({ mode: 'normal' });
export const setScreenState = (mode: ScreenState) => demoStateStore.set({ mode });
export const useScreenState = () => demoStateStore.use().mode;
