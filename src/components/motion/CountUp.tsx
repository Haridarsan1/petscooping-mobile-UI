import React, { useEffect, useRef } from 'react';
import { StyleProp, TextStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring } from 'react-native-reanimated';
import { Text } from '../ScaledText';
import { useCountUp } from '../../theme/useCountUp';
import { spring } from '../../theme/motion';
import { useReduceMotion } from '../../theme/useReduceMotion';
import { useQuiet } from './QuietMotion';

const AText = Animated.createAnimatedComponent(Text);

/** A number that rolls up to its value with a little scale pulse each time it changes (instant with reduce motion). Pass `prefix="$"` for prices. */
export function CountUp({ value, prefix = '', suffix = '', style, accessibilityLabel }: { value: number; prefix?: string; suffix?: string; style?: StyleProp<TextStyle>; accessibilityLabel?: string }) {
  const shown = useCountUp(value);
  const reduce = useReduceMotion();
  const quiet = useQuiet();
  const k = useSharedValue(1);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (!reduce && !quiet) k.value = withSequence(withSpring(1.18, spring.snappy), withSpring(1, spring.bouncy));
  }, [value, reduce, quiet, k]);
  const pulse = useAnimatedStyle(() => ({ transform: [{ scale: k.value }] }));
  return (
    <AText accessibilityLabel={accessibilityLabel ?? `${prefix}${value}${suffix}`} style={[style, pulse]}>
      {prefix}{shown}{suffix}
    </AText>
  );
}
