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
  it('light neutrals are warm: no cool or pink cast (red is at least blue)', () => {
    for (const k of ['cream', 'surface', 'card', 'charcoal', 'inverse', 'border', 'borderStrong', 'lip', 'text2', 'text3', 'placeholder', 'onBright', 'textOnDark2', 'charcoalLip', 'routeBg', 'routeRoad', 'routeIdle'] as const) {
      const n = parseInt(LIGHT[k].slice(1), 16);
      expect({ k, ok: ((n >> 16) & 255) >= (n & 255) }).toEqual({ k, ok: true });
    }
  });
  const pairs: [string, string, string][] = [
    ['charcoal', 'cream', 'ink on page'], ['charcoal', 'card', 'ink on card'], ['charcoal', 'surface', 'ink on surface'],
    ['text2', 'cream', 'secondary text on page'], ['text2', 'card', 'secondary text on card'],
    ['text3', 'cream', 'tertiary text on page'], ['text3', 'card', 'tertiary text on card'],
    ['coral', 'cream', 'coral text on page'], ['coral', 'card', 'coral text on card'],
    ['leafInk', 'leafTint', 'leaf ink on tint'], ['sunnyInk', 'sunnyTint', 'sunny ink on tint'], ['skyInk', 'skyTint', 'sky ink on tint'], ['purpleInk', 'purpleTint', 'purple ink on tint'], ['sandInk', 'sandTint', 'sand ink on tint'], ['peachInk', 'peachTint', 'peach ink on tint'],
    ['leafInk', 'card', 'leaf ink on card'], ['sandInk', 'card', 'sand ink on card'], ['sunnyInk', 'card', 'sunny ink on card'], ['skyInk', 'card', 'sky ink on card'], ['purpleInk', 'card', 'purple ink on card'], ['peachInk', 'card', 'peach ink on card'],
    ['sandInk', 'cream', 'sand ink on page'], ['leafInk', 'cream', 'leaf ink on page'], ['skyInk', 'cream', 'sky ink on page'], ['purpleInk', 'cream', 'purple ink on page'], ['sunnyInk', 'cream', 'sunny ink on page'],
    ['sageDark', 'sageLight', 'sage text on tint'], ['goldDark', 'goldTint', 'gold text on tint'], ['coralPressed', 'pinkTint', 'coral text on tint'],
  ];
  it.each(['leaf', 'sky', 'purple', 'sand'] as const)('white text on %s fill meets AA in both modes', (k) => {
    expect(contrast('#FFFFFF', LIGHT[k])).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#FFFFFF', DARK[k])).toBeGreaterThanOrEqual(4.5);
  });
  it('dark ink on the sunny fill meets AA', () => {
    expect(contrast('#232326', LIGHT.sunny)).toBeGreaterThanOrEqual(4.5);
  });
  it.each([['light', LIGHT], ['dark', DARK]] as const)('%s: body-map labels (ink on the translucent overlay) meet AA over any photo', (_m, map) => {
    const m = /rgba\((\d+),(\d+),(\d+),([\d.]+)\)/.exec(map.overlay)!;
    const a = Number(m[4]);
    for (const photo of [0x00, 0x80, 0xff]) {
      const hex = '#' + [1, 2, 3].map((i) => Math.round(Number(m[i]) * a + photo * (1 - a)).toString(16).padStart(2, '0')).join('');
      expect(contrast(map.charcoal, hex)).toBeGreaterThanOrEqual(4.5);
    }
  });
  for (const [mode, map] of [['light', LIGHT], ['dark', DARK]] as const) {
    it.each(pairs)(`${mode}: %s on %s meets AA (4.5:1) — %s`, (fg, bg) => {
      expect(contrast((map as Record<string, string>)[fg], (map as Record<string, string>)[bg])).toBeGreaterThanOrEqual(4.5);
    });
    it(`${mode}: the dark button (solid) has AA text and stands apart from the card`, () => {
      const m = map as Record<string, string>;
      expect(contrast(m.onSolid, m.solid)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(m.solid, m.card)).toBeGreaterThanOrEqual(3);
    });
    it(`${mode}: white text on coral fills and on inverse surfaces meets AA`, () => {
      expect(contrast('#FFFFFF', (map as Record<string, string>).coralFill)).toBeGreaterThanOrEqual(4.5);
      expect(contrast('#FFFFFF', (map as Record<string, string>).inverse)).toBeGreaterThanOrEqual(4.5);
    });
  }
});
