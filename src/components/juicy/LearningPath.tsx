import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming, withSpring } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { AnimatedPressable as Pressable } from '../motion/AnimatedPressable';
import { CheckIcon, PlayIcon } from '../Icons';
import { useQuiet } from '../motion/QuietMotion';
import { Text } from '../ScaledText';
import { CareLesson } from '../../data/careContent';
import { go } from '../../nav';
import { colors, fonts } from '../../theme';
import { spring } from '../../theme/motion';
import { useLoop } from '../../theme/useLoop';
import { useReduceMotion } from '../../theme/useReduceMotion';

const NODE = 76;
const LIP = 6;
const OFFSETS = [0, 56, 84, 56, 0, -56, -84, -56];

type Hue = { bg: string; lip: string };
const HUES: Record<string, Hue> = {
  leaf: { bg: colors.leaf, lip: colors.leafLip },
  sky: { bg: colors.sky, lip: colors.skyLip },
  purple: { bg: colors.purple, lip: colors.purpleLip },
  coral: { bg: colors.coralFill, lip: colors.coralLip },
};

/**
 * The care path as a winding learning path: big round 3D nodes, the current node pulsing with a bouncing "Start"
 * bubble, finished nodes with a check, locked nodes greyed, and a treasure-style stamp node at the end.
 */
export function LearningPath({ pathId, lessons, hue = 'leaf', hrefFor, focusSignal = 0, onNowY }: { pathId: string; lessons: CareLesson[]; hue?: keyof typeof HUES; hrefFor: (l: CareLesson) => string | null; focusSignal?: number; onNowY?: (y: number) => void }) {
  const h = HUES[hue];
  const rootY = React.useRef(0);
  const nowY = React.useRef(0);
  const report = () => onNowY?.(rootY.current + nowY.current);
  return (
    <View style={{ alignItems: 'center', paddingVertical: 8 }} onLayout={(e) => { rootY.current = e.nativeEvent.layout.y; report(); }}>
      {lessons.map((l, i) => (
        <Node key={`${pathId}-${l.slug}`} lesson={l} index={i} hue={h} href={hrefFor(l)} last={i === lessons.length - 1} focusSignal={focusSignal} onY={(y) => { nowY.current = y; report(); }} />
      ))}
    </View>
  );
}

function Node({ lesson: l, index, hue, href, last, focusSignal, onY }: { lesson: CareLesson; index: number; hue: Hue; href: string | null; last: boolean; focusSignal: number; onY: (y: number) => void }) {
  const reduce = useReduceMotion();
  const quiet = useQuiet();
  const off = OFFSETS[index % OFFSETS.length];
  const now = l.state === 'now';
  const done = l.state === 'done';
  const goal = l.state === 'goal';
  const locked = l.state === 'locked' || l.state === 'next';
  const face = done ? hue.bg : now ? colors.coralFill : goal ? colors.sunny : colors.surface;
  const lip = done ? hue.lip : now ? colors.coralLip : goal ? colors.sunnyLip : colors.lip;
  const pulse = useLoop(1500);
  const ring = useAnimatedStyle(() => ({ opacity: 0.45 * (1 - pulse.value), transform: [{ scale: 1 + 0.5 * pulse.value }] }));
  const bob = useSharedValue(0);
  const y = useSharedValue(0);
  useEffect(() => {
    if (now && !reduce) bob.value = withRepeat(withSequence(withTiming(-6, { duration: 520 }), withTiming(0, { duration: 520 })), -1);
  }, [now, reduce, bob]);
  const bub = useAnimatedStyle(() => ({ transform: [{ translateY: bob.value }] }));
  const press = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  // "Show me": the quest card scrolls here and asks this node to pulse harder for a moment (a static outline with reduce motion)
  const flash = useSharedValue(0);
  const outline = useSharedValue(0);
  useEffect(() => {
    if (!now || focusSignal === 0) return;
    if (reduce) outline.value = withSequence(withTiming(1, { duration: 1 }), withDelay(2200, withTiming(0, { duration: 1 })));
    else flash.value = withSequence(withTiming(1, { duration: 260 }), withTiming(0, { duration: 700 }), withTiming(1, { duration: 260 }), withTiming(0, { duration: 700 }));
  }, [focusSignal, now, reduce, flash, outline]);
  const outlineStyle = useAnimatedStyle(() => ({ opacity: outline.value }));
  const flashRing = useAnimatedStyle(() => ({ opacity: flash.value * 0.7, transform: [{ scale: 1 + flash.value * 0.9 }] }));
  const flashBub = useAnimatedStyle(() => ({ transform: [{ scale: 1 + flash.value * 0.25 }] }));
  const size = goal ? NODE + 14 : NODE;
  const label = now ? `Start lesson: ${l.title}. ${l.meta}` : `${l.title}. ${l.meta}. ${done ? 'Done. Open to practice again' : goal ? 'Path stamp' : 'Locked'}`;
  const body = (
    <View style={{ alignItems: 'center', gap: 8, width: 200 }}>
      <View style={{ width: size, height: size + LIP + 4, alignItems: 'center', justifyContent: 'flex-end' }}>
        {now && !reduce ? <Animated.View style={[{ position: 'absolute', bottom: LIP, width: size, height: size, borderRadius: size / 2, backgroundColor: colors.coralFill }, ring]} /> : null}
        {now && !reduce ? <Animated.View pointerEvents="none" style={[{ position: 'absolute', bottom: LIP, width: size, height: size, borderRadius: size / 2, backgroundColor: colors.coralFill }, flashRing]} /> : null}
        {now && reduce ? <Animated.View pointerEvents="none" style={[{ position: 'absolute', bottom: LIP - 6, width: size + 12, height: size + 12, borderRadius: (size + 12) / 2, borderWidth: 4, borderColor: colors.charcoal }, outlineStyle]} /> : null}
        <View style={{ width: size, height: size + LIP, borderRadius: size / 2, backgroundColor: lip, justifyContent: 'flex-start' }}>
          <Animated.View style={[{ width: size, height: size, borderRadius: size / 2, backgroundColor: face, alignItems: 'center', justifyContent: 'center', borderWidth: locked ? 3 : 0, borderColor: colors.borderStrong }, press]}>
            {done ? <CheckIcon size={30} color="#fff" strokeWidth={3} /> : null}
            {now ? <PlayIcon size={28} /> : null}
            {goal ? (
              <Svg width={38} height={38} viewBox="0 0 24 24" fill="#232326"><Path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z" /></Svg>
            ) : null}
            {locked ? (
              <Svg width={26} height={26} viewBox="0 0 24 24" fill="none" stroke={colors.text3} strokeWidth={2.4} strokeLinecap="round">
                <Path d="M5 11h14v9H5z" /><Path d="M8 11V8a4 4 0 0 1 8 0v3" />
              </Svg>
            ) : null}
          </Animated.View>
        </View>
      </View>
      <Text numberOfLines={2} style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: locked ? colors.text3 : colors.charcoal, textAlign: 'center' }}>{l.title}</Text>
    </View>
  );
  return (
    <Animated.View onLayout={(e) => { if (now) onY(e.nativeEvent.layout.y); }} entering={reduce || quiet ? undefined : FadeInDown.springify().damping(9).stiffness(160).delay(80 + index * 40)} style={{ transform: [{ translateX: off }], alignItems: 'center', marginBottom: last ? 0 : 6 }}>
      {now ? (
        <Animated.View style={[styles.bubble, reduce ? null : bub, reduce ? null : flashBub]}>
          <Text style={{ fontFamily: fonts.headingBold, fontSize: 14, color: colors.coral }}>Start</Text>
          <View style={styles.bubbleTail} />
        </Animated.View>
      ) : null}
      {href ? (
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={label}
          haptic="tap"
          scaleTo={1}
          onPressIn={() => { y.value = reduce ? LIP : withSpring(LIP, spring.snappy); }}
          onPressOut={() => { y.value = reduce ? 0 : withSpring(0, spring.bouncy); }}
          onPress={() => go(href)}
          style={{ minHeight: 44 }}
        >
          {body}
        </Pressable>
      ) : (
        <View accessible accessibilityLabel={label}>{body}</View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  bubble: { backgroundColor: colors.card, borderWidth: 2, borderColor: colors.coralFill, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 6, marginBottom: 8, alignItems: 'center' },
  bubbleTail: { position: 'absolute', bottom: -7, width: 12, height: 12, backgroundColor: colors.card, borderRightWidth: 2, borderBottomWidth: 2, borderColor: colors.coralFill, transform: [{ rotate: '45deg' }] },
});
