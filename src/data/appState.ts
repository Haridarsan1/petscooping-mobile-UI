import { createStore } from './createStore';

/** Notification read/dismiss state and preferences, shared by Home's bell dot and the Updates screen. */
export type NotifPrefs = { visit: boolean; lesson: boolean; health: boolean; recap: boolean; quiet: boolean; sms: boolean; promo: boolean };
type NotifState = { read: Record<string, boolean>; gone: Record<string, boolean>; prefs: NotifPrefs };
/** Seed state; also used by the demo reset. Text messages and promotions are opt-in: both start off. */
export const notifInitial = (): NotifState => ({
  read: {},
  gone: {},
  prefs: { visit: true, lesson: true, health: true, recap: true, quiet: true, sms: false, promo: false },
});
export const notifStore = createStore<NotifState>(notifInitial());

/**
 * Farewell mode, per pet. While a pet is in farewell mode the app switches off celebrations
 * (paw bursts, stamps, recaps), promotions and reminders for that pet.
 */
export const farewellStore = createStore<{ pets: Record<string, boolean> }>({ pets: {} });
export const isFarewell = (petId: string) => !!farewellStore.get().pets[petId];
export const setFarewell = (petId: string, on: boolean) => farewellStore.set((s) => ({ pets: { ...s.pets, [petId]: on } }));
