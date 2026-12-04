import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { Text } from './ScaledText';
import { colors, fonts } from '../theme';

export type BadgeTone = 'sage' | 'gold' | 'coral' | 'leaf' | 'sunny' | 'sky' | 'purple' | 'sand' | 'neutral' | 'dark' | 'overlay' | 'light';

const TONES: Record<BadgeTone, { bg: string; ink: string; edge: string; lip: string }> = {
  sage: { bg: colors.sageLight, ink: colors.sageDark, edge: colors.sageLight, lip: colors.sage },
  gold: { bg: colors.goldTint, ink: colors.goldDark, edge: colors.goldTint, lip: colors.gold },
  coral: { bg: colors.pinkTint, ink: colors.coral, edge: colors.pinkTint, lip: colors.pinkLip },
  leaf: { bg: colors.leafTint, ink: colors.leafInk, edge: colors.leafTint, lip: colors.leaf },
  sunny: { bg: colors.sunnyTint, ink: colors.sunnyInk, edge: colors.sunnyTint, lip: colors.sunny },
  sky: { bg: colors.skyTint, ink: colors.skyInk, edge: colors.skyTint, lip: colors.sky },
  purple: { bg: colors.purpleTint, ink: colors.purpleInk, edge: colors.purpleTint, lip: colors.purple },
  sand: { bg: colors.sandTint, ink: colors.sandInk, edge: colors.sandTint, lip: colors.sand },
  neutral: { bg: colors.surface, ink: colors.text2, edge: colors.surface, lip: colors.lip },
  dark: { bg: colors.inverse, ink: '#FFFFFF', edge: colors.inverse, lip: colors.charcoalLip },
  overlay: { bg: colors.overlay, ink: colors.charcoal, edge: colors.overlay, lip: colors.lip },
  light: { bg: 'rgba(255,255,255,.94)', ink: '#232326', edge: 'rgba(255,255,255,.94)', lip: 'rgba(35,35,38,.28)' },
};

type Props = {
  label: string;
  tone?: BadgeTone;
  icon?: React.ReactNode;
  /** small colored dot before the label */
  dot?: boolean;
  /** compact size for dense rows */
  small?: boolean;
  /** one-off colors (e.g. a service tint); the lip defaults to the ink */
  custom?: { bg: string; ink: string; lip?: string };
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
};

/**
 * Badge: the non-tappable sibling of Chip3D. A flat pill (no lip), because only tappable things have a lip. It never
 * presses. Use it for status tags, counts and labels in the customer and Care Pro apps. Tappable choices stay Chip.
 */
export function Badge({ label, tone = 'neutral', icon, dot, small, custom, style, accessibilityLabel }: Props) {
  const t = custom ? { bg: custom.bg, ink: custom.ink, edge: custom.bg, lip: custom.lip ?? custom.ink } : TONES[tone];
  return (
    <View
      accessible
      accessibilityLabel={accessibilityLabel ?? label}
      style={[s.base, small ? s.small : null, { backgroundColor: t.bg, borderColor: t.edge, borderBottomColor: t.edge }, style]}
    >
      {icon}
      {dot ? <View style={[s.dot, { backgroundColor: t.lip }]} /> : null}
      <Text numberOfLines={1} style={{ fontFamily: fonts.bodyXBold, fontSize: small ? 12 : 13, color: t.ink }}>{label}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  base: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 6, borderRadius: 14, borderWidth: 0, paddingHorizontal: 10, paddingVertical: 4 },
  small: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 12 },
  dot: { width: 7, height: 7, borderRadius: 4 },
});
