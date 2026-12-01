import { Platform, ViewStyle } from 'react-native';

import { Appearance } from 'react-native';
import { COLOR_KEYS, ColorKey, DARK, LIGHT } from './tokens';
import { installWebTheme } from './webTheme';

/**
 * Theme colours. On the web every colour is a CSS variable (see webTheme.ts) so the theme switches instantly.
 * On phones the colours are resolved once at launch from the system setting; a changed choice applies after a restart.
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
  display: { fontFamily: fonts.headingBold, fontSize: 40, color: colors.charcoal },
  h1: { fontFamily: fonts.headingBold, fontSize: 32, color: colors.charcoal },
  h2: { fontFamily: fonts.heading, fontSize: 24, color: colors.charcoal },
  h3: { fontFamily: fonts.heading, fontSize: 20, color: colors.charcoal },
  body: { fontFamily: fonts.bodyMedium, fontSize: 16, color: colors.text2 },
  bodyStrong: { fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.charcoal },
  label: { fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal },
  caption: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.text3 },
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
} as const;

/** Chunky card edge: a thick border with a darker bottom lip. Spread or list it in a card style. */
export const chunky = {
  borderWidth: 2,
  borderColor: colors.border,
  borderBottomWidth: 5,
  borderBottomColor: colors.lip,
} as ViewStyle;
