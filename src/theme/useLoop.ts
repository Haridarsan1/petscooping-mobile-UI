import { useEffect } from 'react';
import { Easing, cancelAnimation, useSharedValue, withRepeat, withTiming, SharedValue } from 'react-native-reanimated';
import { useReduceMotion } from './useReduceMotion';

/** Shared value that loops 0→1 forever. With reduce-motion it rests at `staticValue` (a representative frame). */
export function useLoop(duration: number, staticValue = 1, linear = true): SharedValue<number> {
  const reduce = useReduceMotion();
  const v = useSharedValue(reduce ? staticValue : 0);
  useEffect(() => {
    cancelAnimation(v);
    if (reduce) {
      v.value = staticValue;
      return;
    }
    v.value = 0;
    v.value = withRepeat(withTiming(1, { duration, easing: linear ? Easing.linear : Easing.out(Easing.exp) }), -1, false);
    return () => cancelAnimation(v);
  }, [reduce, duration, staticValue, linear, v]);
  return v;
}
