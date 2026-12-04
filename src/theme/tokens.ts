/**
 * Color tokens, light and dark. The brand stays the same (cream, charcoal, coral, sage, gold); dark uses warm
 * charcoal surfaces (never pure black) and coral / sage lifted for AA contrast. `coralFill` is the coral used
 * for backgrounds that carry white text; `coral` is the coral used for text and icons on the page.
 */
export const LIGHT = {
  cream: '#F5F0E9',
  surface: '#EDE6DC',
  card: '#FFFFFF',
  white: '#FFFFFF',
  charcoal: '#1E1B19',
  inverse: '#1E1B19',
  coral: '#B23A52',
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
  border: '#E9E2D8',
  borderStrong: '#D9CFC2',
  text2: '#4A443F',
  text3: '#6A625A',
  textOnDark2: '#DAD5CE',
  scrim: 'rgba(35,35,38,.45)',
  /** frosted pill/card sitting on a photo */
  overlay: 'rgba(255,255,255,.93)',
  /** v3 palette: each hue has a fill (button / tile), a darker lip, a soft tint and an ink that is readable on the tint */
  leaf: '#347C3C', leafLip: '#245A2A', leafTint: '#E6F4E4', leafInk: '#2A6430',
  sunny: '#F8C531', sunnyLip: '#CC9A10', sunnyTint: '#FFF4CC', sunnyInk: '#6E5000',
  sky: '#2B78BE', skyLip: '#1D5589', skyTint: '#E1F0FC', skyInk: '#1B5185',
  purple: '#7B5BC4', purpleLip: '#563B9C', purpleTint: '#EEE8FA', purpleInk: '#4E3590',
  sand: '#9A6A2E', sandLip: '#744E1F', sandTint: '#F6EBDD', sandInk: '#6B4720',
  peach: '#E8956A', peachLip: '#BD6F45', peachTint: '#FDEBDD', peachInk: '#8A3F14',
  coralLip: '#8F2740', pinkLip: '#D997A4', sageLip: '#5A735D', charcoalLip: '#0B0A08', lip: '#E3D9CC',
  /** fixed colors that must not flip in dark mode: white on fills, dark ink on bright fills, brand blocks */
  /** the dark button: near-black in light mode, a light button with dark text in dark mode, so it never melts into a dark card */
  solid: '#1E1B19', solidLip: '#0B0A08', onSolid: '#FFFFFF',
  onFill: '#FFFFFF', onBright: '#1E1B19', brandPink: '#F4C7CF', brandSage: '#EBF3EC', deviceBlack: '#000000',
  placeholder: '#8F877E', goldSoft: '#E6C473',
  /** illustrated maps (checkout, live visit) and the Care Pro route map */
  mapBg: '#EEEAE3', mapRoad: '#FFFFFF', mapBlock: '#E2DCD3', mapGreen: '#D3E3D5',
  routeBg: '#2E2B28', routeRoad: '#443F3A', routeIdle: '#57514A',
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
  leaf: '#347C3C', leafLip: '#21501F', leafTint: '#1F2E21', leafInk: '#A8DBAA',
  sunny: '#F8C531', sunnyLip: '#B88A10', sunnyTint: '#3A3013', sunnyInk: '#F5D872',
  sky: '#2B78BE', skyLip: '#1B4F80', skyTint: '#1B2A38', skyInk: '#9CCBF0',
  purple: '#7B5BC4', purpleLip: '#4D3490', purpleTint: '#2B2438', purpleInk: '#CDB9F3',
  sand: '#9A6A2E', sandLip: '#5E4118', sandTint: '#33291D', sandInk: '#E6C79D',
  peach: '#E8956A', peachLip: '#9A5632', peachTint: '#3A271C', peachInk: '#F3BE9C',
  coralLip: '#8F2740', pinkLip: '#5E2937', sageLip: '#5A735D', charcoalLip: '#0B0B0D', lip: '#14110F',
  solid: '#F3EEE8', solidLip: '#B5ACA2', onSolid: '#1E1B19',
  onFill: '#FFFFFF', onBright: '#232326', brandPink: '#F4C7CF', brandSage: '#EBF3EC', deviceBlack: '#000000',
  placeholder: '#A39D98', goldSoft: '#9C7A2A',
  mapBg: '#2F2B29', mapRoad: '#3F3A38', mapBlock: '#38332F', mapGreen: '#33443A',
  routeBg: '#2E2E33', routeRoad: '#43434A', routeIdle: '#525058',
};

export const COLOR_KEYS = Object.keys(LIGHT) as ColorKey[];

/** WCAG contrast ratio between two #RRGGBB colors. */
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
