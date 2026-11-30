import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { AnimatedPressable as Pressable } from '../motion/AnimatedPressable';
import { Text } from '../ScaledText';
import Animated, { Easing, FadeInDown, FadeOutUp, ZoomIn, cancelAnimation, runOnJS, useAnimatedProps, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { Button } from '../Button';
import { PawBurst } from '../PawBurst';
import { LessonContent } from '../../data/careContent';
import { colors, fonts } from '../../theme';
import { useLoop } from '../../theme/useLoop';
import { styles } from './styles';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const HOLD_MS = 750;
const CIRC = 2 * Math.PI * 96;
/* ---------- practice ---------- */

export function LessonPractice({ top, lesson, reps, setReps, reduce, onHelp, onFinish }: {
  top: number; lesson: LessonContent; reps: number; setReps: (n: number) => void; reduce: boolean; onHelp: () => void; onFinish: () => void;
}) {
  const goal = reps >= lesson.goalReps;
  const noun = lesson.repNoun ?? 'good sit';
  const cue = lesson.holdCue ?? `when ${lesson.petName} sits`;
  const [holding, setHolding] = useState(false);
  const [burst, setBurst] = useState(false);
  const [plus, setPlus] = useState(false);
  const h = useSharedValue(0);
  const repsRef = useRef(reps);
  repsRef.current = reps;
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const ringProps = useAnimatedProps(() => ({ strokeDashoffset: CIRC * (1 - h.value) }));
  const breath = useLoop(4000, 0);
  const breathStyle = useAnimatedStyle(() => ({ transform: [{ scale: 1 + 0.06 * Math.sin(breath.value * Math.PI) }] }));

  const addRep = useCallback((withBurst: boolean) => {
    setReps(repsRef.current + 1);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    if (withBurst) {
      setBurst(true);
      setPlus(true);
      timers.current.push(setTimeout(() => { setBurst(false); setPlus(false); }, 1000));
    } else {
      setPlus(true);
      timers.current.push(setTimeout(() => setPlus(false), 1000));
    }
  }, [setReps]);

  const holdDone = useCallback(() => {
    setHolding(false);
    h.value = 0;
    addRep(true);
  }, [addRep, h]);

  const start = () => {
    setHolding(true);
    h.value = 0;
    h.value = withTiming(1, { duration: HOLD_MS, easing: Easing.linear }, (f) => {
      if (f) runOnJS(holdDone)();
    });
  };
  const stop = () => {
    if (!holding) return;
    cancelAnimation(h);
    h.value = 0;
    setHolding(false);
  };

  const webKeys = Platform.OS === 'web'
    ? ({ onKeyDown: (e: { key: string; preventDefault: () => void }) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); addRep(false); } } } as object)
    : {};

  return (
    <Animated.View entering={FadeInDown.duration(500)} style={[styles.practice, { top: top + 66 }]}>
      <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal }}>Goal: {lesson.goalReps} {noun}s · session 1 of 3 today</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {Array.from({ length: lesson.goalReps }, (_, i) => (
          <View key={i} style={{ width: 34, height: 8, borderRadius: 8, backgroundColor: i < reps ? colors.sage : colors.border }} />
        ))}
      </View>
      <View style={{ width: 260, height: 260, alignItems: 'center', justifyContent: 'center', marginTop: 6 }}>
        <Animated.View style={[StyleSheet.absoluteFill, { borderRadius: 130, backgroundColor: colors.sageLight }, reduce ? null : breathStyle]} />
        <Svg width={220} height={220} viewBox="0 0 220 220" style={{ position: 'absolute' }} pointerEvents="none">
          <Circle cx={110} cy={110} r={96} fill="none" stroke="#fff" strokeWidth={14} />
          <AnimatedCircle cx={110} cy={110} r={96} fill="none" stroke={colors.coral} strokeWidth={14} strokeLinecap="round" strokeDasharray={CIRC} animatedProps={ringProps} transform="rotate(-90 110 110)" />
        </Svg>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Press and hold ${cue}`}
          accessibilityHint={`Or double tap to log one ${noun}`}
          accessibilityActions={[{ name: 'activate', label: `Log one ${noun}` }]}
          onAccessibilityAction={() => addRep(false)}
          onPressIn={start}
          onPressOut={stop}
          {...webKeys}
          style={[styles.holdBtn, { transform: [{ scale: holding ? 0.94 : 1 }] }]}
        >
          <Animated.Text key={reps} entering={reduce ? undefined : ZoomIn.duration(400)} style={{ fontFamily: fonts.heading, fontSize: 58, color: colors.charcoal }}>{reps}</Animated.Text>
          <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.text3 }}>{holding ? 'Keep holding…' : `Hold ${cue}`}</Text>
        </Pressable>
        {plus ? (
          <Animated.View entering={FadeInDown.duration(200)} exiting={FadeOutUp.duration(300)} style={styles.plus}>
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: '#fff' }}>+1 {noun}</Text>
          </Animated.View>
        ) : null}
        <PawBurst active={burst} count={12} spread={70} />
      </View>
      <Text accessibilityLiveRegion="polite" style={{ fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 21, color: colors.text2, textAlign: 'center', maxWidth: 300 }}>
        {goal ? `Goal reached! Finish now while ${lesson.petName} is still keen.` : `Breathe with the circle. Press and hold the button ${cue}.`}
      </Text>
      <View style={{ width: '100%', flexDirection: 'row', gap: 10, marginTop: 'auto' }}>
        <Button label="It’s not working" variant="light" flex height={52} fontSize={15} onPress={onHelp} />
        <Button label="Finish session" flex height={52} fontSize={15} onPress={onFinish} />
      </View>
    </Animated.View>
  );
}
