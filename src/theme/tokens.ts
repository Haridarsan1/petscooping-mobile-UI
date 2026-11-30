/**
 * Colour tokens, light and dark. The brand stays the same (cream, charcoal, coral, sage, gold); dark uses warm
 * charcoal surfaces (never pure black) and coral / sage lifted for AA contrast. `coralFill` is the coral used
 * for backgrounds that carry white text; `coral` is the coral used for text and icons on the page.
 */
export const LIGHT = {
  cream: '#F8F5F1',
  surface: '#F3EFE9',
  card: '#FFFFFF',
  white: '#FFFFFF',
  charcoal: '#232326',
  inverse: '#232326',
  coral: '#C2415B',
  coralFill: '#C2415B',
  coralPressed: '#A73048',
  pink: '#F4C7CF',
  pinkTint: '#FBE9EC',
  sage: '#78927B',
  sageLight: '#EBF3EC',
  sageDark: '#3F5642',
  gold: '#D4A338',
  goldTint: '#FDF6E2',
  goldDark: '#7A5A0E',
  border: '#ECE7E9',
  borderStrong: '#D5CFD2',
  text2: '#43434A',
  text3: '#525058',
  textOnDark2: '#D8D5DA',
  scrim: 'rgba(35,35,38,.45)',
  /** frosted pill/card sitting on a photo */
  overlay: 'rgba(255,255,255,.93)',
} as const;

export type ColorKey = keyof typeof LIGHT;

export const DARK: Record<ColorKey, string> = {
  cream: '#1C1A19',
  surface: '#252221',
  card: '#2B2827',
  white: '#2B2827',
  charcoal: '#F3EEE8',
  inverse: '#3C3836',
  coral: '#F28299',
  coralFill: '#C2415B',
  coralPressed: '#F5A0B1',
  pink: '#7B3446',
  pinkTint: '#3A2328',
  sage: '#8DB191',
  sageLight: '#222E26',
  sageDark: '#B7D6BA',
  gold: '#E2B84F',
  goldTint: '#352B18',
  goldDark: '#EBCB7E',
  border: '#3B3735',
  borderStrong: '#544F4C',
  text2: '#D4CEC8',
  text3: '#ABA49E',
  textOnDark2: '#D8D5DA',
  scrim: 'rgba(0,0,0,.6)',
  overlay: 'rgba(43,40,39,.9)',
};

export const COLOR_KEYS = Object.keys(LIGHT) as ColorKey[];

/** WCAG contrast ratio between two #RRGGBB colours. */
export function contrast(a: string, b: string): number {
  const lum = (hex: string) => {
    const n = parseInt(hex.slice(1), 16);
    const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
      const c = v / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
