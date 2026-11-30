import React, { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { colors } from '../theme';
import { useReduceMotion } from '../theme/useReduceMotion';

type Props = { value: boolean; onValueChange: (v: boolean) => void; accessibilityLabel: string; disabled?: boolean };

/** 51×31 toggle inside a 44 px touch area. */
export function Switch({ value, onValueChange, accessibilityLabel, disabled }: Props) {
  const reduce = useReduceMotion();
  const p = useSharedValue(value ? 1 : 0);
  useEffect(() => {
    p.value = reduce ? (value ? 1 : 0) : withTiming(value ? 1 : 0, { duration: 220 });
  }, [value, reduce, p]);
  // Cross-fade a sage layer over the grey track (CSS-variable colours can't be interpolated).
  const on = useAnimatedStyle(() => ({ opacity: p.value }));
  const knob = useAnimatedStyle(() => ({ transform: [{ translateX: p.value * 20 }] }));
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: value, disabled: !!disabled }}
      aria-checked={value}
      disabled={disabled}
      hitSlop={8}
      onPress={() => {
        Haptics.selectionAsync().catch(() => {});
        onValueChange(!value);
      }}
      style={[styles.hit, disabled ? { opacity: 0.5 } : null]}
    >
      <View style={styles.track}>
        <Animated.View style={[StyleSheet.absoluteFill, { borderRadius: 16, backgroundColor: colors.sage }, on]} />
        <Animated.View style={[styles.knob, knob]} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hit: { minHeight: 44, minWidth: 51, justifyContent: 'center' },
  track: { width: 51, height: 31, borderRadius: 16, padding: 2, backgroundColor: colors.borderStrong },
  knob: { width: 27, height: 27, borderRadius: 14, backgroundColor: '#FFFFFF' },
});
