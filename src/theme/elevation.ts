import { Platform, ViewStyle } from 'react-native';

/**
 * Four elevation levels. On the web the shadow colour comes from a CSS variable (--pk-shadow-rgb), so the same
 * style is a soft warm-grey shadow in light mode and a deeper black one in dark mode. On phones the colour is
 * resolved at launch like the rest of the theme.
 */
export type Level = 0 | 1 | 2 | 3;
const SPEC: Record<Level, { y: number; blur: number; alpha: number; android: number }> = {
  0: { y: 0, blur: 0, alpha: 0, android: 0 },
  1: { y: 2, blur: 6, alpha: 0.08, android: 1 },
  2: { y: 10, blur: 25, alpha: 0.1, android: 3 },
  3: { y: 30, blur: 60, alpha: 0.4, android: 12 },
};
/** Dark mode needs a heavier shadow to read against dark surfaces. */
const DARK_BOOST = 1.6;

export function elevation(level: Level, dark = false): ViewStyle {
  const s = SPEC[level];
  if (level === 0) return {};
  const alpha = Math.min(0.75, dark ? s.alpha * DARK_BOOST : s.alpha);
  return Platform.select<ViewStyle>({
    web: { boxShadow: `0 ${s.y}px ${s.blur}px rgba(var(--pk-shadow-rgb, 35,35,38),${alpha})` } as ViewStyle,
    default: { shadowColor: dark ? '#000' : '#232326', shadowOffset: { width: 0, height: s.y }, shadowOpacity: alpha, shadowRadius: s.blur / 2, elevation: s.android },
  }) as ViewStyle;
}
export const elevations = { e0: elevation(0), e1: elevation(1), e2: elevation(2), e3: elevation(3) } as const;
