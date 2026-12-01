import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { colors } from '../../theme';
import { duration, spring } from '../../theme/motion';
import { useReduceMotion } from '../../theme/useReduceMotion';
import { useQuiet } from './QuietMotion';

/**
 * Thick, rounded progress bar. The fill springs to its value, a soft shine sweeps along it, and it pops when it
 * reaches 100%. With reduce motion (and in quiet screens) it is a plain static bar.
 */
export function JuicyBar({ value, color = colors.leaf, lip = colors.leafLip, track = colors.surface, height = 18, label }: { value: number; color?: string; lip?: string; track?: string; height?: number; label?: string }) {
  const reduce = useReduceMotion();
  const quiet = useQuiet();
  const still = reduce || quiet;
  const v = Math.max(0, Math.min(1, value));
  const p = useSharedValue(still ? v : 0);
  const shine = useSharedValue(0);
  const pop = useSharedValue(1);
  useEffect(() => {
    p.value = still ? v : withSpring(v, spring.gentle);
    if (!still && v >= 1) pop.value = withDelay(260, withSequence(withSpring(1.08, spring.pop), withSpring(1, spring.bouncy)));
  }, [v, still, p, pop]);
  useEffect(() => {
    if (still) return;
    shine.value = withRepeat(withDelay(900, withTiming(1, { duration: 1400, easing: Easing.inOut(Easing.quad) })), -1);
  }, [still, shine]);
  const fill = useAnimatedStyle(() => ({ width: `${Math.max(0, Math.min(1, p.value)) * 100}%` }));
  const sweep = useAnimatedStyle(() => ({ left: `${-30 + 150 * shine.value}%` }));
  const wrap = useAnimatedStyle(() => ({ transform: [{ scaleY: pop.value }] }));
  return (
    <Animated.View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(v * 100) }}
      style={[{ height: height + 3, borderRadius: height / 2 }, wrap]}
    >
      <View style={[StyleSheet.absoluteFill, { backgroundColor: track, borderRadius: height / 2, height }]} />
      <Animated.View style={[{ height: height + 3, borderRadius: height / 2, backgroundColor: lip, overflow: 'hidden', minWidth: v > 0 ? height : 0 }, fill]}>
        <View style={{ height, borderRadius: height / 2, backgroundColor: color, overflow: 'hidden' }}>
          <View style={{ position: 'absolute', left: 6, right: 6, top: 3, height: Math.max(3, height * 0.22), borderRadius: 4, backgroundColor: 'rgba(255,255,255,.35)' }} />
          {still ? null : <Animated.View style={[{ position: 'absolute', top: 0, bottom: 0, width: '26%', backgroundColor: 'rgba(255,255,255,.35)', transform: [{ skewX: '-20deg' }] }, sweep]} />}
        </View>
      </Animated.View>
    </Animated.View>
  );
}
