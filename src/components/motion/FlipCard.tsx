import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { spring } from '../../theme/motion';
import { useReduceMotion } from '../../theme/useReduceMotion';

/** Two faces; `flipped` turns the card over (cross-fades with reduce motion). Both faces are in the tree, only one is announced. */
export function FlipCard({ flipped, front, back, style }: { flipped: boolean; front: React.ReactNode; back: React.ReactNode; style?: object }) {
  const reduce = useReduceMotion();
  const t = useSharedValue(flipped ? 1 : 0);
  useEffect(() => {
    t.value = reduce ? withTiming(flipped ? 1 : 0, { duration: 160 }) : withSpring(flipped ? 1 : 0, spring.gentle);
  }, [flipped, reduce, t]);
  const f = useAnimatedStyle(() => (reduce ? { opacity: 1 - t.value } : { transform: [{ perspective: 900 }, { rotateY: `${interpolate(t.value, [0, 1], [0, 180])}deg` }], opacity: t.value < 0.5 ? 1 : 0 }));
  const b = useAnimatedStyle(() => (reduce ? { opacity: t.value } : { transform: [{ perspective: 900 }, { rotateY: `${interpolate(t.value, [0, 1], [180, 360])}deg` }], opacity: t.value >= 0.5 ? 1 : 0 }));
  return (
    <View style={style}>
      <Animated.View accessibilityElementsHidden={flipped} importantForAccessibility={flipped ? 'no-hide-descendants' : 'auto'} style={[StyleSheet.absoluteFill, f]}>{front}</Animated.View>
      <Animated.View accessibilityElementsHidden={!flipped} importantForAccessibility={!flipped ? 'no-hide-descendants' : 'auto'} style={[StyleSheet.absoluteFill, b]}>{back}</Animated.View>
    </View>
  );
}
