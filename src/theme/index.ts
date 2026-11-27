import { Platform, ViewStyle } from 'react-native';

export const colors = {
  cream: '#F8F5F1',
  surface: '#F3EFE9',
  white: '#FFFFFF',
  charcoal: '#232326',
  coral: '#C2415B',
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
} as const;

export const fonts = {
  heading: 'Unbounded_600SemiBold',
  headingMedium: 'Unbounded_500Medium',
  headingBold: 'Unbounded_700Bold',
  body: 'Manrope_400Regular',
  bodyMedium: 'Manrope_500Medium',
  bodySemi: 'Manrope_600SemiBold',
  bodyBold: 'Manrope_700Bold',
  bodyXBold: 'Manrope_800ExtraBold',
} as const;

export const type = {
  h1: { fontFamily: fonts.heading, fontSize: 22, color: colors.charcoal },
  h2: { fontFamily: fonts.heading, fontSize: 20, color: colors.charcoal },
  display: { fontFamily: fonts.heading, fontSize: 26, color: colors.charcoal },
  body: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.text2 },
  bodyStrong: { fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal },
  caption: { fontFamily: fonts.bodyBold, fontSize: 12, color: colors.text3 },
  label: { fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.charcoal },
} as const;

export const radius = { sm: 11, md: 14, lg: 18, xl: 22, sheet: 28, pill: 999 } as const;
export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, gutter: 20 } as const;
export const TOUCH = 44;
export const PHONE = { width: 390, height: 844, radius: 44 } as const;

const shadow = (offsetY: number, blur: number, opacity: number, elevation: number): ViewStyle =>
  Platform.select<ViewStyle>({
    web: { boxShadow: `0 ${offsetY}px ${blur}px rgba(35,35,38,${opacity})` } as ViewStyle,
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
