import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../ScaledText';
import Animated, { FadeInDown, useAnimatedProps, useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Circle, Defs, Marker, Path } from 'react-native-svg';
import { colors, fonts } from '../../theme';
import { useLoop } from '../../theme/useLoop';
import { useReduceMotion } from '../../theme/useReduceMotion';
import { styles } from './styles';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedPath = Animated.createAnimatedComponent(Path);
/* ---------- step demos ---------- */

function Caption({ text }: { text: string }) {
  if (!text) return null;
  return (
    <Animated.View entering={FadeInDown.springify().damping(10).stiffness(170).delay(300)} style={styles.caption}>
      <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal }}>{text}</Text>
    </Animated.View>
  );
}

export function Demo0({ caption }: { caption: string }) {
  const p = useLoop(1600, 0.25);
  const circle = useAnimatedProps(() => {
    const s = 1 + 0.25 * Math.sin(p.value * Math.PI);
    return { r: 30 * s, opacity: 0.95 - 0.4 * Math.sin(p.value * Math.PI) };
  });
  return (
    <>
      <Svg viewBox="0 0 350 330" preserveAspectRatio="xMidYMid slice" style={StyleSheet.absoluteFill} accessibilityLabel="Treat held at the puppy’s nose">
        <AnimatedCircle cx={172} cy={178} fill="none" stroke="#fff" strokeWidth={2.5} strokeDasharray="5 6" animatedProps={circle} />
        <Circle cx={172} cy={178} r={8} fill={colors.coral} stroke="#fff" strokeWidth={3} />
      </Svg>
      <Caption text={caption} />
    </>
  );
}

const PATH = 'M172 178 C170 140 176 106 200 84';
const bez = (t: number, a: number, b: number, c: number, d: number) => {
  'worklet';
  const u = 1 - t;
  return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d;
};

export function Demo1({ caption }: { caption: string }) {
  const p = useLoop(1800, 1, false);
  const dash = useAnimatedProps(() => ({ strokeDashoffset: 220 * (1 - p.value) }));
  const dot = useAnimatedProps(() => ({ cx: bez(p.value, 172, 170, 176, 200), cy: bez(p.value, 178, 140, 106, 84) }));
  return (
    <>
      <Svg viewBox="0 0 350 330" preserveAspectRatio="xMidYMid slice" style={StyleSheet.absoluteFill} accessibilityLabel="Move the treat slowly up and back over her head">
        <Defs>
          <Marker id="pk-arrow" viewBox="0 0 10 10" refX={8} refY={5} markerWidth={5} markerHeight={5} orient="auto">
            <Path d="M0 0L10 5L0 10z" fill="#fff" />
          </Marker>
        </Defs>
        <AnimatedPath d={PATH} fill="none" stroke="#fff" strokeWidth={4} strokeLinecap="round" strokeDasharray="220" markerEnd="url(#pk-arrow)" animatedProps={dash} />
        <AnimatedCircle r={8} fill={colors.coral} stroke="#fff" strokeWidth={3} animatedProps={dot} />
      </Svg>
      <Caption text={caption} />
    </>
  );
}

export function Demo2() {
  const p = useLoop(3000, 0.4);
  const r1 = useAnimatedProps(() => {
    const t = (p.value * 2) % 1;
    return { r: 12 + 58 * t, opacity: 1 - t };
  });
  const r2 = useAnimatedProps(() => {
    const t = (p.value * 2 + 0.5) % 1;
    return { r: 12 + 58 * t, opacity: 1 - t };
  });
  const [lit, setLit] = useState(0);
  const reduce = useReduceMotion();
  useEffect(() => {
    if (reduce) return;
    const iv = setInterval(() => setLit((l) => (l + 1) % 3), 1000);
    return () => clearInterval(iv);
  }, [reduce]);
  const labels = ['She sits', '“Yes!”', 'Treat'];
  return (
    <>
      <Svg viewBox="0 0 350 330" preserveAspectRatio="xMidYMid slice" style={StyleSheet.absoluteFill} accessibilityLabel="Reward the moment she sits">
        <AnimatedCircle cx={172} cy={178} fill="none" stroke={colors.pink} strokeWidth={4} animatedProps={r1} />
        <AnimatedCircle cx={172} cy={178} fill="none" stroke="#fff" strokeWidth={3} animatedProps={r2} />
      </Svg>
      <View style={styles.litRow}>
        {labels.map((l, i) => (
          <View key={l} style={[styles.lit, { backgroundColor: i === lit ? colors.coralFill : colors.overlay, transform: [{ scale: i === lit ? 1.06 : 1 }] }]}>
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: i === lit ? '#fff' : colors.charcoal }}>{l}</Text>
          </View>
        ))}
      </View>
    </>
  );
}

export function Demo3() {
  const stats = [['2 min', 'per session'], ['3×', 'a day'], ['End', 'on a win']];
  return (
    <Animated.View entering={FadeInDown.springify().damping(10).stiffness(170).delay(200)} style={styles.stats}>
      {stats.map(([a, b]) => (
        <View key={a} style={styles.stat}>
          <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 18, color: colors.charcoal }}>{a}</Text>
          <Text style={{ fontFamily: fonts.bodyBold, fontSize: 12, color: colors.text3 }}>{b}</Text>
        </View>
      ))}
    </Animated.View>
  );
}

export function GlowDot() {
  const p = useLoop(1400, 0);
  const s = useAnimatedStyle(() => ({ opacity: 0.95 - 0.4 * Math.sin(p.value * Math.PI), transform: [{ scale: 1 + 0.25 * Math.sin(p.value * Math.PI) }] }));
  return <Animated.View style={[{ width: 7, height: 7, borderRadius: 4, backgroundColor: colors.pink }, s]} />;
}

export function HeartGlyph({ color = colors.coral, size = 16 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill={color === colors.coral ? color : 'none'} stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />
    </Svg>
  );
}
