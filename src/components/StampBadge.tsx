import React, { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import { Text } from './ScaledText';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { colors, fonts } from '../theme';
import { useReduceMotion } from '../theme/useReduceMotion';

type Props = { text: string; size?: number; rotate?: number; delay?: number; color?: string };

/** Passport stamp that presses in (scale + rotate), static when reduce-motion is on. */
export function StampBadge({ text, size = 46, rotate = -8, delay = 0, color = colors.goldDark }: Props) {
  const reduce = useReduceMotion();
  const p = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    if (reduce) {
      p.value = 1;
      return;
    }
    p.value = withDelay(delay, withTiming(1, { duration: 600 }));
  }, [reduce, delay, p]);
  const style = useAnimatedStyle(() => ({
    opacity: Math.min(1, p.value * 1.6),
    transform: [{ scale: 2.4 - 1.4 * p.value }, { rotate: `${rotate - 25 * (1 - p.value)}deg` }],
  }));
  return (
    <Animated.View
      accessible
      accessibilityLabel={`${text} stamp`}
      style={[styles.badge, { width: size, height: size, borderRadius: size / 2, borderColor: color }, style]}
    >
      <Text style={[styles.text, { color, fontSize: size * 0.185 }]}>{text}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  badge: { borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  text: { fontFamily: fonts.headingBold, textAlign: 'center' },
});
