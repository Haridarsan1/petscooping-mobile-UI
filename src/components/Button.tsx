import React from 'react';
import { StyleProp, StyleSheet, TextStyle, View, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { AnimatedPressable as Pressable } from './motion/AnimatedPressable';
import { Text } from './ScaledText';
import { comingSoon } from '../data/ui';
import { playSfx } from '../data/sound';
import { colors, fonts } from '../theme';
import { spring } from '../theme/motion';
import { useReduceMotion } from '../theme/useReduceMotion';
import { useQuiet } from './motion/QuietMotion';

export type ButtonVariant = 'primary' | 'dark' | 'outline' | 'ghost' | 'tint' | 'black' | 'light' | 'green' | 'sunny' | 'sky' | 'purple';

/** Buttons are flat now (no darker lip). Kept at 0 for any import that still reads it. */
export const LIP = 0;

type Props = {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  /** large 56 (default) or medium 48; any number is accepted, never below 44 */
  height?: number;
  fontSize?: number;
  radius?: number;
  left?: React.ReactNode;
  disabled?: boolean;
  flex?: boolean;
  haptic?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
};

/** face, lip (bottom edge), text, optional border */
export const BUTTON_COLORS: Record<ButtonVariant, { bg: string; lip: string; fg: string; border?: string }> = {
  primary: { bg: colors.coralFill, lip: colors.coralLip, fg: '#FFFFFF' },
  dark: { bg: colors.solid, lip: colors.solidLip, fg: colors.onSolid },
  black: { bg: '#000000', lip: '#2A2A2E', fg: '#FFFFFF' },
  light: { bg: colors.card, lip: colors.lip, fg: colors.charcoal, border: colors.borderStrong },
  outline: { bg: colors.card, lip: colors.lip, fg: colors.charcoal, border: colors.borderStrong },
  ghost: { bg: 'transparent', lip: 'transparent', fg: colors.text2 },
  tint: { bg: colors.sunnyTint, lip: colors.sunnyLip, fg: colors.sunnyInk },
  green: { bg: colors.leaf, lip: colors.leafLip, fg: '#FFFFFF' },
  sunny: { bg: colors.sunny, lip: colors.sunnyLip, fg: '#232326' },
  sky: { bg: colors.sky, lip: colors.skyLip, fg: '#FFFFFF' },
  purple: { bg: colors.purple, lip: colors.purpleLip, fg: '#FFFFFF' },
};

/**
 * A flat rounded button. On press it dips slightly (scale) with a spring; reduce motion and quiet mode skip the motion.
 */
export function Button({
  label, onPress, variant = 'primary', height = 56, fontSize = 17, radius = 16, left, disabled, flex, haptic = true,
  accessibilityLabel, style, textStyle,
}: Props) {
  const v = BUTTON_COLORS[variant];
  const reduce = useReduceMotion();
  const quiet = useQuiet();
  const flat = variant === 'ghost';
  const h = Math.max(44, height);
  const r = Math.min(radius, 14);
  const y = useSharedValue(1);
  const face = useAnimatedStyle(() => ({ transform: [{ scale: y.value }] }));
  const down = () => {
    if (flat || disabled || reduce || quiet) return;
    y.value = withSpring(0.97, spring.snappy);
  };
  const up = () => {
    if (flat || reduce || quiet) return;
    y.value = withSpring(1, spring.bouncy);
  };
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      scaleTo={1}
      haptic={haptic ? 'tap' : 'none'}
      onPressIn={down}
      onPressOut={up}
      onPress={() => { if (haptic) playSfx('tap', quiet); (onPress ?? comingSoon)(); }}
      style={[{ height: h, borderRadius: r, opacity: disabled ? 0.5 : 1 }, flex ? { flex: 1 } : null, style]}
    >
      <Animated.View
        style={[
          styles.base,
          { height: h, borderRadius: r, backgroundColor: v.bg, borderWidth: v.border ? 1 : 0, borderColor: v.border },
          face,
        ]}
      >
        <View style={styles.row}>
          {left}
          <Text style={[{ color: v.fg, fontFamily: fonts.bodyXBold, fontSize, letterSpacing: 0.2 }, textStyle]}>{label}</Text>
        </View>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
});
