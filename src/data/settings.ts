import { createStore } from './createStore';
import { ThemePref, applyWebTheme } from '../theme/webTheme';

/**
 * Accessibility and language preferences. Persisted to localStorage on the web (guarded) and kept in
 * memory elsewhere. These are the user's own preferences, so "Reset demo" does not touch them.
 */
export type Lang = 'en' | 'es';
export type MotionPref = 'system' | 'reduce';
export type Settings = { lang: Lang; textScale: number; motion: MotionPref; theme: ThemePref; /** mascot Pip (default on) */ pip: boolean; /** sound effects (default off) */ sound: boolean };

export const TEXT_SCALE_MIN = 0.85;
export const TEXT_SCALE_MAX = 1.3;
export const clampScale = (n: number) => Math.round(Math.max(TEXT_SCALE_MIN, Math.min(TEXT_SCALE_MAX, n)) * 20) / 20;

const KEY = 'pawkeep.demo.settings.v1';
const DEFAULTS: Settings = { lang: 'en', textScale: 1, motion: 'system', theme: 'system', pip: true, sound: false };

type Storage = { getItem(k: string): string | null; setItem(k: string, v: string): void };
const storage = (): Storage | null => {
  try {
    return (globalThis as { localStorage?: Storage }).localStorage ?? null;
  } catch {
    return null;
  }
};

function load(): Settings {
  try {
    const raw = storage()?.getItem(KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<Settings>;
      return {
        lang: p.lang === 'es' ? 'es' : 'en',
        textScale: typeof p.textScale === 'number' ? clampScale(p.textScale) : 1,
        motion: p.motion === 'reduce' ? 'reduce' : 'system',
        theme: p.theme === 'light' || p.theme === 'dark' ? p.theme : 'system',
        pip: p.pip !== false,
        sound: p.sound === true,
      };
    }
  } catch {
    /* ignore */
  }
  return { ...DEFAULTS };
}

export const settingsStore = createStore<Settings>(load());
applyWebTheme(settingsStore.get().theme);

export function updateSettings(patch: Partial<Settings>) {
  const next = { ...patch };
  if (next.textScale !== undefined) next.textScale = clampScale(next.textScale);
  settingsStore.set(next);
  if (next.theme) applyWebTheme(next.theme);
  try {
    storage()?.setItem(KEY, JSON.stringify(settingsStore.get()));
  } catch {
    /* storage blocked: keep in memory */
  }
}

export const useSettings = () => settingsStore.use();
export const useTextScale = () => settingsStore.use().textScale;
