import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { PawIcon } from './Icons';
import { colors } from '../theme';
import { useReduceMotion } from '../theme/useReduceMotion';

const PALETTE = [colors.coral, colors.gold, colors.sage];

function Particle({ i, count, spread, delay }: { i: number; count: number; spread: number; delay: number }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withDelay(delay + (i % 4) * 30, withTiming(1, { duration: 950 }));
  }, [i, delay, p]);
  const a = (i / count) * Math.PI * 2 + 0.3;
  const d = spread + (i % 3) * 16;
  const style = useAnimatedStyle(() => ({
    opacity: p.value === 0 ? 0 : 1 - p.value,
    transform: [
      { translateX: Math.cos(a) * d * p.value },
      { translateY: Math.sin(a) * d * p.value },
      { scale: 0.4 + 0.6 * p.value },
      { rotate: `${i * 39 * p.value}deg` },
    ],
  }));
  return (
    <Animated.View style={[styles.particle, style]}>
      <PawIcon size={14} color={PALETTE[i % 3]} />
    </Animated.View>
  );
}

type Props = { active: boolean; count?: number; spread?: number; delay?: number; top?: `${number}%` };

/** Confetti of paw prints from the center of its parent. Renders nothing when reduce-motion is on. */
export function PawBurst({ active, count = 12, spread = 62, delay = 0, top = '50%' }: Props) {
  const reduce = useReduceMotion();
  if (!active || reduce) return null;
  return (
    <View pointerEvents="none" style={[styles.origin, { top }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {Array.from({ length: count }, (_, i) => (
        <Particle key={i} i={i} count={count} spread={spread} delay={delay} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  origin: { position: 'absolute', left: '50%', width: 0, height: 0 },
  particle: { position: 'absolute', left: -7, top: -7 },
});
