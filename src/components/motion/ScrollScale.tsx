import React from 'react';
import Animated, { SharedValue, interpolate, useAnimatedStyle, Extrapolation } from 'react-native-reanimated';
import { useReduceMotion } from '../../theme/useReduceMotion';

/** A carousel item that is full size when it sits at the left edge and eases down as it scrolls away. No effect with reduce motion. */
export function ScrollScale({ scrollX, index, step, children }: { scrollX: SharedValue<number>; index: number; step: number; children: React.ReactNode }) {
  const reduce = useReduceMotion();
  const style = useAnimatedStyle(() => {
    if (reduce) return {};
    const d = scrollX.value - index * step;
    return {
      transform: [{ scale: interpolate(d, [-step, 0, step], [0.94, 1, 0.94], Extrapolation.CLAMP) }],
      opacity: interpolate(d, [-step, 0, step], [0.8, 1, 0.8], Extrapolation.CLAMP),
    };
  });
  return <Animated.View style={style}>{children}</Animated.View>;
}
