import { Platform, ViewStyle } from 'react-native';

import { Appearance } from 'react-native';
import { COLOR_KEYS, ColorKey, DARK, LIGHT } from './tokens';
import { installWebTheme } from './webTheme';

/**
 * Theme colors. On the web every color is a CSS variable (see webTheme.ts) so the theme switches instantly.
 * On phones the colors are resolved once at launch from the system setting; a changed choice applies after a restart.
 */
const IS_WEB = Platform.OS === 'web';
if (IS_WEB) installWebTheme();
const nativeDark = !IS_WEB && Appearance.getColorScheme() === 'dark';
export const colors = Object.fromEntries(
  COLOR_KEYS.map((k) => [k, IS_WEB ? `var(--pk-${k})` : nativeDark ? DARK[k] : LIGHT[k]]),
) as Record<ColorKey, string>;

/**
 * Font family names are the same on every platform: native registers them with expo-font (useAppFonts.native.ts) and
 * the web declares the same names in public/index.html. On the web a fallback stack follows the name so text is
 * readable (and close in width) until the WOFF2 files arrive.
 */
const WEB_FALLBACK = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
const face = (name: string) => (IS_WEB ? `${name}, ${WEB_FALLBACK}` : name);
export const fonts = {
  heading: face('Unbounded_600SemiBold'),
  headingMedium: face('Unbounded_500Medium'),
  headingBold: face('Unbounded_700Bold'),
  body: face('Manrope_400Regular'),
  bodyMedium: face('Manrope_500Medium'),
  bodySemi: face('Manrope_600SemiBold'),
  bodyBold: face('Manrope_700Bold'),
  bodyXBold: face('Manrope_800ExtraBold'),
} as const;

export const type = {
  display: { fontFamily: fonts.headingBold, fontSize: 38, letterSpacing: -0.8, color: colors.charcoal },
  h1: { fontFamily: fonts.headingBold, fontSize: 30, letterSpacing: -0.7, color: colors.charcoal },
  h2: { fontFamily: fonts.heading, fontSize: 23, letterSpacing: -0.4, color: colors.charcoal },
  h3: { fontFamily: fonts.heading, fontSize: 19, letterSpacing: -0.3, color: colors.charcoal },
  body: { fontFamily: fonts.bodyMedium, fontSize: 16, color: colors.text2 },
  bodyStrong: { fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.charcoal },
  label: { fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal },
  caption: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.text3 },
  /** card and section titles inside cards: Manrope ExtraBold, not the wide Unbounded */
  cardTitle: { fontFamily: fonts.bodyXBold, fontSize: 17, letterSpacing: -0.2, color: colors.charcoal },
  /** big numerals: rings, prices, counts, stats (Unbounded 700) */
  bigNum: { fontFamily: fonts.headingBold, fontSize: 40, color: colors.charcoal },
} as const;

export const radius = { sm: 11, md: 14, lg: 18, xl: 22, sheet: 28, pill: 999 } as const;
export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, gutter: 20 } as const;
export const TOUCH = 44;
export const PHONE = { width: 390, height: 844, radius: 44 } as const;

const shadow = (offsetY: number, blur: number, opacity: number, elevation: number): ViewStyle =>
  Platform.select<ViewStyle>({
    web: { boxShadow: `0 ${offsetY}px ${blur}px rgba(var(--pk-shadow-rgb, 35,35,38),${opacity})` } as ViewStyle,
    default: {
      shadowColor: '#232326',
      shadowOffset: { width: 0, height: offsetY },
      shadowOpacity: opacity,
      shadowRadius: blur / 2,
      elevation,
    },
  }) as ViewStyle;

export const shadows = {
  chip: shadow(2, 6, 0.08, 1),
  card: shadow(10, 25, 0.1, 3),
  bar: shadow(30, 60, 0.4, 12),
  /** two low, warm layers for content cards: 0 1px 2px / .06 and 0 6px 18px / .06 */
  soft: Platform.select<ViewStyle>({
    web: { boxShadow: '0 1px 2px rgba(var(--pk-shadow-rgb, 84,58,32),.06), 0 6px 18px rgba(var(--pk-shadow-rgb, 84,58,32),.06)' } as ViewStyle,
    default: { shadowColor: '#543A20', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 9, elevation: 1 },
  }) as ViewStyle,
} as const;

/** Content card edge: a 1px warm border and a soft shadow. Cards never look pressable; only buttons, chips and tiles have a lip. */
export const cardEdge = { borderWidth: 1, borderColor: colors.border, ...shadows.soft } as ViewStyle;
/** Kept for existing imports: now the card edge. */
export const chunky = cardEdge;
/** The thick border with a darker bottom lip, only for things you press (round header buttons, choice tiles, the demo fab). */
export const pressEdge = {
  borderWidth: 2,
  borderColor: colors.border,
  borderBottomWidth: 5,
  borderBottomColor: colors.lip,
} as ViewStyle;
