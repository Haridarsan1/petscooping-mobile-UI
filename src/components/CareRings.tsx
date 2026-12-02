import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { Image } from 'expo-image';

import { PawBurst } from './PawBurst';
import { colors } from '../theme';
import { useReduceMotion } from '../theme/useReduceMotion';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const RINGS = [
  { key: 'learn', r: 58, track: colors.pinkTint, color: colors.coral, delay: 0 },
  { key: 'care', r: 44, track: colors.sageLight, color: colors.sage, delay: 150 },
  { key: 'play', r: 30, track: colors.goldTint, color: colors.gold, delay: 300 },
] as const;

function Ring({ r, track, color, delay, value }: { r: number; track: string; color: string; delay: number; value: number }) {
  const reduce = useReduceMotion();
  const c = 2 * Math.PI * r;
  const p = useSharedValue(reduce ? value : 0);
  useEffect(() => {
    p.value = reduce ? value : withDelay(delay, withTiming(value, { duration: 1400 }));
  }, [value, reduce, delay, p]);
  const props = useAnimatedProps(() => ({ strokeDashoffset: c * (1 - p.value) }));
  return (
    <>
      <Circle cx={66} cy={66} r={r} fill="none" stroke={track} strokeWidth={12} />
      <AnimatedCircle
        cx={66}
        cy={66}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth={12}
        strokeLinecap="round"
        strokeDasharray={c}
        animatedProps={props}
        transform="rotate(-90 66 66)"
      />
    </>
  );
}

type Props = {
  learn: number;
  care: number;
  play: number;
  image: number;
  accessibilityLabel: string;
  /** increment to bump the center photo and fire the paw burst */
  burstKey?: number;
  /** increment when a ring closes: a soft glow pulses behind the rings */
  glowKey?: number;
};

/** Three concentric progress rings (Learn / Care / Play) with the pet photo in the middle. */
export function CareRings({ learn, care, play, image, accessibilityLabel, burstKey = 0, glowKey = 0 }: Props) {
  const reduce = useReduceMotion();
  const values = { learn, care, play };
  const bump = useSharedValue(1);
  const [burst, setBurst] = React.useState(false);

  useEffect(() => {
    if (burstKey === 0) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the paw burst is a timed reaction to a new burstKey
    setBurst(true);
    if (!reduce) bump.value = withSequence(withTiming(1.18, { duration: 200 }), withTiming(1, { duration: 300 }));
    const t = setTimeout(() => setBurst(false), 950);
    return () => clearTimeout(t);
  }, [burstKey, reduce, bump]);

  const photo = useAnimatedStyle(() => ({ transform: [{ scale: bump.value }] }));
  const glow = useSharedValue(0);
  useEffect(() => {
    if (glowKey === 0 || reduce) return;
    glow.value = withSequence(withTiming(1, { duration: 450 }), withTiming(0, { duration: 1000 }));
  }, [glowKey, reduce, glow]);
  const glowStyle = useAnimatedStyle(() => ({ opacity: glow.value * 0.7, transform: [{ scale: 1 + glow.value * 0.16 }] }));

  return (
    <View style={styles.box} accessible accessibilityRole="image" accessibilityLabel={accessibilityLabel}>
      <Animated.View pointerEvents="none" style={[styles.glow, glowStyle]} />
      <Svg width={132} height={132} viewBox="0 0 132 132">
        {RINGS.map((rg) => (
          <Ring key={rg.key} r={rg.r} track={rg.track} color={rg.color} delay={rg.delay} value={values[rg.key]} />
        ))}
      </Svg>
      <Animated.View style={[styles.photo, photo]}>
        <Image source={image} style={styles.img} contentFit="cover" accessibilityLabel="" />
      </Animated.View>
      <PawBurst active={burst} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { width: 132, height: 132 },
  glow: { position: 'absolute', left: 4, top: 4, right: 4, bottom: 4, borderRadius: 66, backgroundColor: colors.gold },
  photo: { position: 'absolute', left: 48, top: 48, width: 36, height: 36 },
  img: { width: 36, height: 36, borderRadius: 18 },
});
