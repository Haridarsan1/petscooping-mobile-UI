import { COLOR_KEYS, DARK, LIGHT, contrast } from './tokens';

describe('theme tokens', () => {
  it('every light token has a dark pair and no extras', () => {
    expect(Object.keys(DARK).sort()).toEqual(Object.keys(LIGHT).sort());
    for (const k of COLOR_KEYS) expect(typeof DARK[k]).toBe('string');
  });
  it('dark surfaces are warm charcoal, never pure black', () => {
    for (const k of ['cream', 'surface', 'card'] as const) {
      expect(DARK[k]).not.toMatch(/^#0+$/i);
      expect(parseInt(DARK[k].slice(1), 16)).toBeGreaterThan(0x0f0f0f);
    }
  });
  const pairs: [string, string, string][] = [
    ['charcoal', 'cream', 'ink on page'], ['charcoal', 'card', 'ink on card'], ['charcoal', 'surface', 'ink on surface'],
    ['text2', 'cream', 'secondary text on page'], ['text2', 'card', 'secondary text on card'],
    ['text3', 'cream', 'tertiary text on page'], ['text3', 'card', 'tertiary text on card'],
    ['coral', 'cream', 'coral text on page'], ['coral', 'card', 'coral text on card'],
    ['leafInk', 'leafTint', 'leaf ink on tint'], ['sunnyInk', 'sunnyTint', 'sunny ink on tint'], ['skyInk', 'skyTint', 'sky ink on tint'], ['purpleInk', 'purpleTint', 'purple ink on tint'],
    ['sageDark', 'sageLight', 'sage text on tint'], ['goldDark', 'goldTint', 'gold text on tint'], ['coralPressed', 'pinkTint', 'coral text on tint'],
  ];
  it.each(['leaf', 'sky', 'purple'] as const)('white text on %s fill meets AA in both modes', (k) => {
    expect(contrast('#FFFFFF', LIGHT[k])).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#FFFFFF', DARK[k])).toBeGreaterThanOrEqual(4.5);
  });
  it('dark ink on the sunny fill meets AA', () => {
    expect(contrast('#232326', LIGHT.sunny)).toBeGreaterThanOrEqual(4.5);
  });
  for (const [mode, map] of [['light', LIGHT], ['dark', DARK]] as const) {
    it.each(pairs)(`${mode}: %s on %s meets AA (4.5:1) — %s`, (fg, bg) => {
      expect(contrast((map as Record<string, string>)[fg], (map as Record<string, string>)[bg])).toBeGreaterThanOrEqual(4.5);
    });
    it(`${mode}: white text on coral fills and on inverse surfaces meets AA`, () => {
      expect(contrast('#FFFFFF', (map as Record<string, string>).coralFill)).toBeGreaterThanOrEqual(4.5);
      expect(contrast('#FFFFFF', (map as Record<string, string>).inverse)).toBeGreaterThanOrEqual(4.5);
    });
  }
});
