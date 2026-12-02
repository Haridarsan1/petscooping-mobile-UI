import React, { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedProps, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { Text } from '../ScaledText';
import { colors, fonts } from '../../theme';
import { duration, easing } from '../../theme/motion';
import { useReduceMotion } from '../../theme/useReduceMotion';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

/** Animated progress ring with a center label (e.g. "3/5"). The arc grows to its value; instant with reduce motion. */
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
  const sweep = useSharedValue(0);
  useEffect(() => {
    if (reduce) return;
    sweep.value = withRepeat(withTiming(360, { duration: 3200, easing: Easing.linear }), -1);
  }, [reduce, sweep]);
  const spin = useAnimatedStyle(() => ({ transform: [{ rotate: `${sweep.value}deg` }] }));
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }} accessible accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: total, now: value }} accessibilityLabel={`${value} of ${total} visits done`}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ position: 'absolute' }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={track ?? colors.border} strokeWidth={stroke} fill="none" />
        <AnimatedCircle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round" strokeDasharray={c} animatedProps={arc} rotation={-90} origin={`${size / 2}, ${size / 2}`} />
      </Svg>
      {reduce || frac <= 0 ? null : (
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', width: size, height: size }, spin]}>
          <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
            <Circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,.55)" strokeWidth={Math.max(2, stroke * 0.35)} fill="none" strokeLinecap="round" strokeDasharray={`${c * 0.06} ${c}`} />
          </Svg>
        </Animated.View>
      )}
      <Text style={{ fontFamily: fonts.headingBold, fontSize: size * 0.26, color: colors.charcoal }}>{label ?? `${value}/${total}`}</Text>
      {sub ? <Text style={{ fontFamily: fonts.bodyBold, fontSize: 13, color: colors.text3 }}>{sub}</Text> : null}
    </View>
  );
}
