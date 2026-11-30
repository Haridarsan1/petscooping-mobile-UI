import { createStore } from './createStore';

/** Which global sheets are open. They can be opened from any screen and are rendered once at the root. */
export const uiStore = createStore<{ switcherOpen: boolean; signOutOpen: boolean; askOpen: boolean; askAction: string; emergencyOpen: boolean }>({
  switcherOpen: false, signOutOpen: false, askOpen: false, askAction: '', emergencyOpen: false,
});
export const openSwitcher = () => uiStore.set({ switcherOpen: true, signOutOpen: false });
export const closeSwitcher = () => uiStore.set({ switcherOpen: false });
export const confirmSignOut = () => uiStore.set({ signOutOpen: true, switcherOpen: false });
export const closeSignOut = () => uiStore.set({ signOutOpen: false });
/** One consistent "Ask the account owner" sheet for every blocked action. `action` reads like "change the plan". */
export const openAskOwner = (action: string) => uiStore.set({ askOpen: true, askAction: action });
export const closeAskOwner = () => uiStore.set({ askOpen: false });
/** Shown for any control that is not built yet, so no button is ever silently dead. */
export type ToastItem = { id: number; message: string; action?: { label: string; onPress: () => void } };
export const toastStore = createStore<{ items: ToastItem[] }>({ items: [] });
let toastSeq = 0;
/** Pushes a toast onto the stack (newest last, at most 3). */
export const pushToast = (message: string, action?: ToastItem['action']) => toastStore.set((s) => ({ items: [...s.items.slice(-2), { id: ++toastSeq, message, action }] }));
export const dismissToast = (id: number) => toastStore.set((s) => ({ items: s.items.filter((t) => t.id !== id) }));
export const comingSoon = (what = 'This') => pushToast(`${what} is coming in the MVP`);
export const openEmergency = () => uiStore.set({ emergencyOpen: true });
export const closeEmergency = () => uiStore.set({ emergencyOpen: false });
