import { useCallback, useState } from 'react';
import type { LayoutChangeEvent } from 'react-native';
import { SharedValue, runOnJS, useAnimatedReaction, useSharedValue } from 'react-native-reanimated';
import { useReduceMotion } from './useReduceMotion';

/**
 * Flips `seen` to true once a section (a direct child of the scroll content) has scrolled into view.
 * With reduce-motion it is true from the start, so content is simply there.
 */
export function useScrollReveal(scrollY: SharedValue<number>, viewH: number, margin = 80) {
  const reduce = useReduceMotion();
  const y = useSharedValue(99999);
  const [seen, setSeen] = useState(false);
  useAnimatedReaction(
    () => scrollY.value + viewH > y.value + margin,
    (now, prev) => {
      if (now && !prev) runOnJS(setSeen)(true);
    },
    [viewH, margin],
  );
  const onLayout = useCallback(
    (e: LayoutChangeEvent) => {
      y.value = e.nativeEvent.layout.y;
    },
    [y],
  );
  return { seen: seen || reduce, onLayout };
}
