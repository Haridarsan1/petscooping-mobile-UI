import { TEXT_SCALE_MAX, TEXT_SCALE_MIN, clampScale, settingsStore, updateSettings } from './settings';

describe('settings', () => {
  beforeEach(() => updateSettings({ lang: 'en', textScale: 1, motion: 'system' }));
  it('clamps the text scale to the supported range and rounds to 5%', () => {
    expect(clampScale(0.2)).toBe(TEXT_SCALE_MIN);
    expect(clampScale(9)).toBe(TEXT_SCALE_MAX);
    expect(clampScale(1.12)).toBe(1.1);
    updateSettings({ textScale: 5 });
    expect(settingsStore.get().textScale).toBe(TEXT_SCALE_MAX);
  });
  it('keeps language and the motion override', () => {
    updateSettings({ lang: 'es', motion: 'reduce' });
    expect(settingsStore.get()).toMatchObject({ lang: 'es', motion: 'reduce' });
  });
  it('survives blocked storage', () => {
    (globalThis as { localStorage?: unknown }).localStorage = {
      getItem: () => { throw new Error('blocked'); },
      setItem: () => { throw new Error('blocked'); },
    };
    expect(() => updateSettings({ textScale: 1.2 })).not.toThrow();
    expect(settingsStore.get().textScale).toBe(1.2);
    delete (globalThis as { localStorage?: unknown }).localStorage;
  });
});
