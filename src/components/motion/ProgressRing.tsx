import React, { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedProps, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { Text } from '../ScaledText';
import { colors, fonts } from '../../theme';
import { duration, easing } from '../../theme/motion';
import { useReduceMotion } from '../../theme/useReduceMotion';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

/** Animated progress ring with a centre label (e.g. "3/5"). The arc grows to its value; instant with reduce motion. */
export function ProgressRing({ value, total, size = 92, stroke = 10, track, color = colors.sage, label, sub }: { value: number; total: number; size?: number; stroke?: number; track?: string; color?: string; label?: string; sub?: string }) {
  const reduce = useReduceMotion();
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const frac = total > 0 ? Math.min(1, value / total) : 0;
  const p = useSharedValue(reduce ? frac : 0);
  useEffect(() => {
    p.value = reduce ? frac : withTiming(frac, { duration: duration.slow + 300, easing: easing.standard });
  }, [frac, reduce, p]);
  const arc = useAnimatedProps(() => ({ strokeDashoffset: c * (1 - p.value) }));
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }} accessible accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: total, now: value }} accessibilityLabel={`${value} of ${total} visits done`}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ position: 'absolute' }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={track ?? colors.border} strokeWidth={stroke} fill="none" />
        <AnimatedCircle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round" strokeDasharray={c} animatedProps={arc} rotation={-90} origin={`${size / 2}, ${size / 2}`} />
      </Svg>
      <Text style={{ fontFamily: fonts.heading, fontSize: size * 0.24, color: colors.charcoal }}>{label ?? `${value}/${total}`}</Text>
      {sub ? <Text style={{ fontFamily: fonts.bodyBold, fontSize: 10.5, color: colors.text3 }}>{sub}</Text> : null}
    </View>
  );
}
