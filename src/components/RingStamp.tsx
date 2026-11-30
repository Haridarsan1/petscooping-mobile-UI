import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from './ScaledText';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { fonts, colors } from '../theme';
import { useReduceMotion } from '../theme/useReduceMotion';

type Props = {
  size: number;
  color: string;
  rot?: number;
  /** change to replay the press animation */
  replayKey?: number;
  delay?: number;
  earned?: boolean;
  borderWidth?: number;
  filled?: string;
  children: React.ReactNode;
  accessibilityLabel?: string;
};

/**
 * Double-ring passport stamp. Presses in (scale 2.4 → 1 with a small overshoot and rotation) and leaves
 * an ink ripple. Unearned stamps are dashed and static. Static when reduce-motion is on.
 */
export function RingStamp({ size, color, rot = -6, replayKey = 0, delay = 0, earned = true, borderWidth = 3, filled = colors.card, children, accessibilityLabel }: Props) {
  const reduce = useReduceMotion();
  const p = useSharedValue(reduce || !earned ? 1 : 0);
  const ink = useSharedValue(1);
  useEffect(() => {
    if (reduce || !earned) {
      p.value = 1;
      return;
    }
    p.value = 0;
    ink.value = 0;
    p.value = withDelay(delay, withTiming(1, { duration: 600 }));
    ink.value = withDelay(delay + 350, withTiming(1, { duration: 600 }));
  }, [replayKey, reduce, earned, delay, p, ink]);

  const face = useAnimatedStyle(() => {
    const t = p.value;
    // 0→.55: big → .88, .55→.75: → 1.06, →1: 1
    const scale = t < 0.55 ? 2.4 - (1.52 * t) / 0.55 : t < 0.75 ? 0.88 + (0.18 * (t - 0.55)) / 0.2 : 1.06 - (0.06 * (t - 0.75)) / 0.25;
    const r = t < 0.55 ? -25 + ((rot + 25) * t) / 0.55 : rot;
    return { opacity: Math.min(1, t * 2.2), transform: [{ scale }, { rotate: `${r}deg` }] };
  });
  const inkStyle = useAnimatedStyle(() => ({ opacity: p.value === 0 ? 0 : 0.45 * (1 - ink.value), transform: [{ scale: 0.6 + 1.2 * ink.value }] }));

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }} accessible accessibilityLabel={accessibilityLabel}>
      {earned ? <Animated.View style={[StyleSheet.absoluteFill, { borderRadius: size / 2, backgroundColor: color }, inkStyle]} /> : null}
      <Animated.View
        style={[
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            borderWidth: earned ? borderWidth : 2,
            borderStyle: earned ? 'solid' : 'dashed',
            borderColor: earned ? color : colors.borderStrong,
            backgroundColor: earned ? filled : colors.cream,
            alignItems: 'center',
            justifyContent: 'center',
          },
          earned ? face : { transform: [{ rotate: '0deg' }] },
        ]}
      >
        {children}
      </Animated.View>
    </View>
  );
}

/** Inner ring + label used inside RingStamp. */
export function StampInner({ size, color, earned = true, title, sub, titleSize = 10.5, subSize = 9.5 }: { size: number; color: string; earned?: boolean; title: string; sub?: string; titleSize?: number; subSize?: number }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: 1.5,
        borderStyle: earned ? 'solid' : 'dashed',
        borderColor: earned ? color : colors.text3,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 2,
        opacity: earned ? 1 : 0.8,
      }}
    >
      <Text style={{ fontFamily: fonts.heading, fontSize: titleSize, letterSpacing: 0.4, textTransform: 'uppercase', lineHeight: titleSize * 1.15, textAlign: 'center', color: earned ? color : colors.text3 }}>{title}</Text>
      {sub ? <Text style={{ fontFamily: fonts.bodyXBold, fontSize: subSize, opacity: 0.85, color: earned ? color : colors.text3 }}>{sub}</Text> : null}
    </View>
  );
}
