import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { Image } from 'expo-image';
import { Illustration } from '../illustrations';
import { Sparkles } from '../care/Sparkles';
import { AnimatedPressable as Pressable } from '../motion/AnimatedPressable';
import { Text } from '../ScaledText';
import { HandSignal, SIGNAL_LABEL, SignalId } from './Signals';
import type { LessonContent } from '../../data/careContent';
import { petImages } from '../../data/images';
import { useT } from '../../data/i18n';
import { playSfx } from '../../data/sound';
import { colors, fonts } from '../../theme';
import { haptic, spring } from '../../theme/motion';

const TRAVEL = 200;
const PATH = `M52 ${TRAVEL + 28} C 52 ${TRAVEL * 0.6}, 112 ${TRAVEL * 0.55}, 112 28`;

/** Drag the treat (or toy) slowly along the path, up and back over the pet's nose. A button does the same move for people who cannot drag. */
export function LureGame({ lesson, onDone, reduce }: { lesson: LessonContent; onDone: () => void; reduce: boolean }) {
  const y = useSharedValue(0);
  const x = useSharedValue(0);
  const [burst, setBurst] = useState(0);
  const [done, setDone] = useState(false);
  const art = lesson.slug === 'gentle-play' ? 'toy' : 'treat';
  const finish = () => {
    if (done) return;
    setDone(true);
    setBurst(1);
    haptic.success();
    playSfx('correct');
    setTimeout(onDone, 800);
  };
  const auto = () => {
    if (done) return;
    x.value = reduce ? 60 : withTiming(60, { duration: 600 });
    y.value = reduce ? -TRAVEL : withTiming(-TRAVEL, { duration: 600 });
    finish();
  };
  const pan = Gesture.Pan()
    .onUpdate((e) => { x.value = Math.max(-20, Math.min(80, e.translationX)); y.value = Math.max(-TRAVEL - 10, Math.min(0, e.translationY)); })
    .onEnd(() => {
      if (y.value < -TRAVEL + 40) runOnJS(finish)();
      else { x.value = withSpring(0); y.value = withSpring(0); }
    });
  const treat = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }, { translateY: y.value }] }));
  return (
    <View style={styles.lure}>
      <Image source={petImages[lesson.petImage ?? 'bella']} style={styles.lurePet} contentFit="cover" accessibilityLabel="" />
      <Svg width={170} height={TRAVEL + 70} viewBox={`0 0 170 ${TRAVEL + 70}`} style={StyleSheet.absoluteFill} pointerEvents="none">
        <Path d={PATH} stroke={colors.card} strokeWidth={10} strokeLinecap="round" strokeDasharray="2 18" fill="none" />
        <Path d={PATH} stroke={colors.coralFill} strokeWidth={4} strokeLinecap="round" strokeDasharray="2 18" fill="none" />
      </Svg>
      <View style={styles.goal}><Illustration name="shield" size={34} /></View>
      <GestureDetector gesture={pan}>
        <Animated.View style={[styles.treat, treat]}><Illustration name={art} size={60} /></Animated.View>
      </GestureDetector>
      <Sparkles x={112} y={30} burstKey={burst} />
      <Pressable accessibilityRole="button" accessibilityLabel={`Move the ${art} for me`} onPress={auto} style={styles.autoBtn}>
        <Svg width={22} height={22} viewBox="0 0 24 24"><Path d="M8 5v14l11-7z" fill={colors.charcoal} /></Svg>
      </Pressable>
    </View>
  );
}

/** Tap the right hand signal out of three pictures. A wrong tap shakes it and lets you try again. */
export function SignalGame({ q, onDone, reduce }: { q: NonNullable<LessonContent['signal']>; onDone: () => void; reduce: boolean }) {
  const t = useT();
  const [picked, setPicked] = useState<SignalId | null>(null);
  const [burst, setBurst] = useState(0);
  const shake = useSharedValue(0);
  const right = q.options[q.right];
  const pick = (id: SignalId) => {
    if (picked === right) return;
    setPicked(id);
    if (id === right) {
      haptic.success();
      playSfx('correct');
      setBurst((b) => b + 1);
      setTimeout(onDone, 800);
    } else {
      haptic.warning();
      playSfx('almost');
      if (!reduce) shake.value = withSequence(withTiming(-8, { duration: 70 }), withTiming(8, { duration: 70 }), withTiming(0, { duration: 70 }));
    }
  };
  const wobble = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));
  return (
    <View style={{ alignItems: 'center', gap: 22, paddingTop: 12 }}>
      <Text accessibilityRole="header" style={{ fontFamily: fonts.heading, fontSize: 26, color: colors.charcoal, textAlign: 'center' }}>{t(q.text)}</Text>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {q.options.map((id) => {
          const isRight = picked === id && id === right;
          const isWrong = picked === id && id !== right;
          return (
            <Animated.View key={id} style={isWrong ? wobble : undefined}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${SIGNAL_LABEL[id]} hand signal`}
                accessibilityState={{ selected: picked === id }}
                onPress={() => pick(id)}
                style={[styles.signal, isRight ? { borderColor: colors.leaf, backgroundColor: colors.leafTint } : isWrong ? { borderColor: colors.gold, backgroundColor: colors.goldTint } : null]}
              >
                <HandSignal id={id} size={86} />
              </Pressable>
            </Animated.View>
          );
        })}
      </View>
      <Sparkles x={195} y={150} burstKey={burst} count={10} />
    </View>
  );
}

const styles = StyleSheet.create({
  lure: { alignSelf: 'center', width: 170, height: TRAVEL + 70, marginTop: 40 },
  lurePet: { position: 'absolute', left: 6, bottom: 0, width: 84, height: 84, borderRadius: 42, borderWidth: 4, borderColor: colors.card },
  goal: { position: 'absolute', left: 95, top: 0 },
  treat: { position: 'absolute', left: 22, top: TRAVEL - 34 },
  autoBtn: { position: 'absolute', right: -70, bottom: 4, width: 48, height: 48, borderRadius: 24, backgroundColor: colors.card, borderWidth: 2, borderColor: colors.borderStrong, alignItems: 'center', justifyContent: 'center' },
  signal: { width: 108, height: 120, borderRadius: 24, borderWidth: 3, borderColor: colors.border, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
});
