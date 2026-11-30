import React from 'react';
import { StyleProp, StyleSheet, TextStyle, View, ViewStyle } from 'react-native';
import { AnimatedPressable as Pressable } from './motion/AnimatedPressable';
import { Text } from './ScaledText';
import { comingSoon } from '../data/ui';
import { colors, fonts } from '../theme';

export type ButtonVariant = 'primary' | 'dark' | 'outline' | 'ghost' | 'tint' | 'black' | 'light';

type Props = {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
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

const V: Record<ButtonVariant, { bg: string; pressed: string; fg: string; border?: string }> = {
  primary: { bg: colors.coralFill, pressed: '#A73048', fg: '#FFFFFF' },
  dark: { bg: colors.inverse, pressed: '#3A3A3F', fg: '#FFFFFF' },
  black: { bg: '#000000', pressed: '#222222', fg: '#FFFFFF' },
  light: { bg: colors.white, pressed: colors.surface, fg: colors.charcoal, border: colors.borderStrong },
  outline: { bg: 'transparent', pressed: colors.surface, fg: colors.charcoal, border: colors.charcoal },
  ghost: { bg: 'transparent', pressed: colors.surface, fg: colors.text2 },
  tint: { bg: colors.goldTint, pressed: colors.surface, fg: colors.goldDark },
};

export function Button({
  label, onPress, variant = 'primary', height = 56, fontSize = 16, radius = 999, left, disabled, flex, haptic = true,
  accessibilityLabel, style, textStyle,
}: Props) {
  const v = V[variant];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      haptic={haptic ? 'tap' : 'none'}
      onPress={() => (onPress ?? comingSoon)()}
      style={({ pressed }) => [
        styles.base,
        {
          height: Math.max(44, height),
          borderRadius: radius,
          backgroundColor: pressed ? v.pressed : v.bg,
          borderWidth: v.border ? 1.5 : 0,
          borderColor: v.border,
          opacity: disabled ? 0.5 : 1,
        },
        flex ? { flex: 1 } : null,
        style,
      ]}
    >
      <View style={styles.row}>
        {left}
        <Text style={[{ color: v.fg, fontFamily: fonts.bodyXBold, fontSize }, textStyle]}>{label}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
});
