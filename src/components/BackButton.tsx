import React from 'react';
import { colors } from '../theme';
import { StyleProp, StyleSheet, ViewStyle } from 'react-native';
import { AnimatedPressable as Pressable } from './motion/AnimatedPressable';
import { ChevronLeft, CloseIcon } from './Icons';
import { back } from '../nav';

type Props = {
  label?: string;
  onPress?: () => void;
  /** where to go when there is no history (deep link / web refresh) */
  fallback?: string;
  variant?: 'back' | 'close';
  translucent?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** 44 px round back/close button used at the top of every pushed screen. */
export function BackButton({ label, onPress, fallback = '/', variant = 'back', translucent, style }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label ?? (variant === 'close' ? 'Close' : 'Back')}
      onPress={onPress ?? (() => back(fallback))}
      style={[styles.btn, translucent ? styles.translucent : null, style]}
    >
      {variant === 'close' ? <CloseIcon size={18} strokeWidth={2.2} /> : <ChevronLeft size={20} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  translucent: { backgroundColor: colors.overlay },
});
