import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { colors } from '../../theme';
import { useReduceMotion } from '../../theme/useReduceMotion';

const STAR = 'M12 1l2.6 7.4L22 11l-7.4 2.6L12 21l-2.6-7.4L2 11l7.4-2.6z';
const TINTS = [colors.sunny, colors.brandPink, colors.skyTint, colors.leafTint];

function Star({ i, count }: { i: number; count: number }) {
  const p = useSharedValue(0);
  useEffect(() => { p.value = withDelay((i % 5) * 40, withTiming(1, { duration: 700 })); }, [i, p]);
  const a = (i / count) * Math.PI * 2;
  const d = 26 + (i % 3) * 14;
  const style = useAnimatedStyle(() => ({
    opacity: 1 - p.value,
    transform: [{ translateX: Math.cos(a) * d * p.value }, { translateY: Math.sin(a) * d * p.value - 8 * p.value }, { scale: 0.5 + 0.7 * (1 - Math.abs(p.value - 0.4)) }],
  }));
  return (
    <Animated.View style={[styles.star, style]}>
      <Svg width={16} height={16} viewBox="0 0 24 24"><Path d={STAR} fill={TINTS[i % TINTS.length]} /></Svg>
    </Animated.View>
  );
}

/** A small burst of stars at a point. `burstKey` restarts it. Static single star with reduce motion. */
export function Sparkles({ x, y, burstKey, count = 8 }: { x: number; y: number; burstKey: number; count?: number }) {
  const reduce = useReduceMotion();
  if (!burstKey) return null;
  if (reduce) {
    return (
      <View pointerEvents="none" style={[styles.origin, { left: x, top: y }]}>
        <View style={styles.star}><Svg width={16} height={16} viewBox="0 0 24 24"><Path d={STAR} fill={colors.sunny} /></Svg></View>
      </View>
    );
  }
  return (
    <View key={burstKey} pointerEvents="none" style={[styles.origin, { left: x, top: y }]} importantForAccessibility="no-hide-descendants">
      {Array.from({ length: count }, (_, i) => <Star key={i} i={i} count={count} />)}
    </View>
  );
}
const styles = StyleSheet.create({
  origin: { position: 'absolute', width: 0, height: 0 },
  star: { position: 'absolute', left: -8, top: -8 },
});
