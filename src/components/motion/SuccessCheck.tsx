import React, { useEffect } from 'react';
import Animated, { useAnimatedProps, useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { colors } from '../../theme';
import { haptic, spring } from '../../theme/motion';
import { useReduceMotion } from '../../theme/useReduceMotion';
import { useQuiet } from './QuietMotion';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const LEN = 24;

/** A circle that pops in with a check that draws itself, plus a success haptic. Static with reduce motion or in quiet mode. */
export function SuccessCheck({ size = 56, color = colors.sage, hapticOn = true }: { size?: number; color?: string; hapticOn?: boolean }) {
  const quiet = useQuiet();
  const reduce = useReduceMotion() || quiet;
  const pop = useSharedValue(reduce ? 1 : 0);
  const draw = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    if (reduce) return;
    pop.value = withSpring(1, spring.bouncy);
    draw.value = withDelay(120, withTiming(1, { duration: 320 }));
    if (hapticOn) haptic.success();
  }, [reduce, pop, draw, hapticOn]);
  const circle = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }], opacity: Math.min(1, pop.value * 1.4) }));
  const stroke = useAnimatedProps(() => ({ strokeDashoffset: LEN * (1 - draw.value) }));
  return (
    <Animated.View accessibilityLabel="Done" accessibilityRole="image" style={[{ width: size, height: size, borderRadius: size / 2, backgroundColor: color, alignItems: 'center', justifyContent: 'center' }, circle]}>
      <Svg width={size * 0.5} height={size * 0.5} viewBox="0 0 24 24" fill="none">
        <AnimatedPath d="M5 12.5l4.5 4.5L19 7.5" stroke="#fff" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={LEN} animatedProps={stroke} />
      </Svg>
    </Animated.View>
  );
}
