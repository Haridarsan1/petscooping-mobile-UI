import { createStore } from './createStore';

/** Notification read/dismiss state and preferences, shared by Home's bell dot and the Updates screen. */
export type NotifPrefs = { visit: boolean; lesson: boolean; health: boolean; recap: boolean; quiet: boolean; sms: boolean; promo: boolean };
export const notifStore = createStore<{ read: Record<string, boolean>; gone: Record<string, boolean>; prefs: NotifPrefs }>({
  read: {},
  gone: {},
  // Text messages and promotions are opt-in: both start off.
  prefs: { visit: true, lesson: true, health: true, recap: true, quiet: true, sms: false, promo: false },
});

/**
 * Farewell mode, per pet. While a pet is in farewell mode the app switches off celebrations
 * (paw bursts, stamps, recaps), promotions and reminders for that pet.
 */
export const farewellStore = createStore<{ pets: Record<string, boolean> }>({ pets: {} });
export const isFarewell = (petId: string) => !!farewellStore.get().pets[petId];
export const setFarewell = (petId: string, on: boolean) => farewellStore.set((s) => ({ pets: { ...s.pets, [petId]: on } }));
