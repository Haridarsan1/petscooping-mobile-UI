import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { colors } from '../theme';

export const CARD_LIP = 4;

/**
 * Card3D: a thick rounded card with a darker bottom lip. Use `tone` for a coloured card
 * (leaf, sunny, sky, purple, coral, pink) or leave it neutral. Pass `onPress` through a Pressable wrapper
 * when the card is tappable (the lip stays put; the card content animates).
 */
export type Tone = 'neutral' | 'leaf' | 'sunny' | 'sky' | 'purple' | 'coral' | 'pink' | 'sage';
export const TONES: Record<Tone, { bg: string; lip: string; ink: string; border: string }> = {
  neutral: { bg: colors.card, lip: colors.lip, ink: colors.charcoal, border: colors.border },
  leaf: { bg: colors.leafTint, lip: colors.leaf, ink: colors.leafInk, border: colors.leaf },
  sunny: { bg: colors.sunnyTint, lip: colors.sunnyLip, ink: colors.sunnyInk, border: colors.sunny },
  sky: { bg: colors.skyTint, lip: colors.sky, ink: colors.skyInk, border: colors.sky },
  purple: { bg: colors.purpleTint, lip: colors.purple, ink: colors.purpleInk, border: colors.purple },
  coral: { bg: colors.pinkTint, lip: colors.coralFill, ink: colors.coralPressed, border: colors.coralFill },
  pink: { bg: colors.pinkTint, lip: colors.pinkLip, ink: colors.coralPressed, border: colors.pink },
  sage: { bg: colors.sageLight, lip: colors.sageLip, ink: colors.sageDark, border: colors.sage },
};

export function Card3D({ children, tone = 'neutral', style, radius = 22, lip = CARD_LIP }: { children: React.ReactNode; tone?: Tone; style?: StyleProp<ViewStyle>; radius?: number; lip?: number }) {
  const t = TONES[tone];
  return (
    <View style={{ borderRadius: radius, backgroundColor: t.lip, paddingBottom: lip }}>
      <View style={[s.face, { borderRadius: radius, backgroundColor: t.bg, borderColor: t.border }, style]}>{children}</View>
    </View>
  );
}

/** A big round icon tile in a hue (service colours, quests, path nodes). */
export function IconTile({ children, tone = 'sunny', size = 56 }: { children: React.ReactNode; tone?: Tone; size?: number }) {
  const t = TONES[tone];
  return (
    <View style={{ width: size, height: size + 4, borderRadius: size / 2, backgroundColor: t.lip }}>
      <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: t.bg, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: t.border }}>{children}</View>
    </View>
  );
}

const s = StyleSheet.create({ face: { borderWidth: 2, padding: 16 } });
