import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  FadeInDown,
  FadeOutUp,
  ZoomIn,
  cancelAnimation,
  runOnJS,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, Marker, Path } from 'react-native-svg';
import { useLocalSearchParams } from 'expo-router';
import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import { BackButton } from '../../../src/components/BackButton';
import { BottomSheet } from '../../../src/components/BottomSheet';
import { Button } from '../../../src/components/Button';
import { ChevronLeft } from '../../../src/components/Icons';
import { PawBurst } from '../../../src/components/PawBurst';
import { RingStamp, StampInner } from '../../../src/components/RingStamp';
import { api } from '../../../src/data/api';
import { LessonContent } from '../../../src/data/careContent';
import { petImages } from '../../../src/data/images';
import { useApi } from '../../../src/data/useApi';
import { go, useTopPad } from '../../../src/nav';
import { colors, fonts, radius, type } from '../../../src/theme';
import { useLoop } from '../../../src/theme/useLoop';
import { useReduceMotion } from '../../../src/theme/useReduceMotion';

type Phase = 'learn' | 'quiz' | 'practice' | 'done';
const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedPath = Animated.createAnimatedComponent(Path);
const HOLD_MS = 750;
const CIRC = 2 * Math.PI * 96;

export default function LessonRoute() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const lesson = useApi<LessonContent | null>(() => api.getLesson(String(slug)), [slug]);
  const top = useTopPad();
  if (lesson === undefined) return <View style={styles.root} accessibilityLabel="Loading" />;
  if (lesson === null) {
    return (
      <View style={[styles.root, { paddingTop: top, paddingHorizontal: 24, gap: 14 }]}>
        <BackButton variant="close" fallback="/care" />
        <Text accessibilityRole="header" style={type.h1}>This lesson is coming soon</Text>
        <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 15, lineHeight: 23, color: colors.text2 }}>
          The demo includes one full animated lesson, “Teach Sit”. Other lessons in the path will arrive with the content team.
        </Text>
        <Button label="Try “Teach Sit”" onPress={() => go('/care/lesson/sit')} />
      </View>
    );
  }
  return <Lesson lesson={lesson} top={top} />;
}

function Lesson({ lesson, top }: { lesson: LessonContent; top: number }) {
  const reduce = useReduceMotion();
  const { height: winH } = useWindowDimensions();
  // On short screens the demo shrinks so the step text and buttons stay visible.
  const demoH = Math.max(170, Math.min(330, winH - top - 60 - 100 - 190));
  const [phase, setPhase] = useState<Phase>('learn');
  const [step, setStep] = useState(0);
  const [q, setQ] = useState(0);
  const [answer, setAnswer] = useState<number | null>(null);
  const [reps, setReps] = useState(0);
  const [help, setHelp] = useState(false);
  const [quizBurst, setQuizBurst] = useState(false);

  const cur = lesson.steps[step];
  const quiz = lesson.quiz[q];
  const answered = answer !== null;
  const correct = answered && answer === quiz.right;

  const prog =
    phase === 'learn' ? 8 + step * 10
    : phase === 'quiz' ? 48 + q * 10 + (answered ? 8 : 0)
    : phase === 'practice' ? 70 + Math.min(lesson.goalReps, reps) * 5
    : 100;
  const progW = useSharedValue(prog);
  useEffect(() => {
    progW.value = reduce ? prog : withTiming(prog, { duration: 600 });
  }, [prog, reduce, progW]);
  const progStyle = useAnimatedStyle(() => ({ width: `${progW.value}%` }));

  const phaseName = { learn: 'learn', quiz: 'quick check', practice: 'practice', done: 'complete' }[phase];
  const learnPct = phase === 'done' ? '80%' : '60%';

  return (
    <View style={styles.root}>
      <View style={[styles.header, { top }]}>
        <BackButton variant="close" label="Close lesson" fallback="/care" />
        <View style={{ flex: 1, gap: 6 }}>
          <Text style={{ fontFamily: fonts.bodyBold, fontSize: 12, color: colors.text3 }}>
            {lesson.pathLabel} · lesson {lesson.lessonNo} of {lesson.lessonTotal} · {phaseName}
          </Text>
          <View style={styles.progTrack} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: prog }}>
            <Animated.View style={[styles.progFill, progStyle]} />
          </View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <HeartGlyph />
          <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.coral }}>{learnPct}</Text>
        </View>
      </View>

      {phase === 'learn' && (
        <>
          <View style={[styles.demo, { top: top + 60, height: demoH }]}>
            <Image source={petImages.bella} style={[StyleSheet.absoluteFill, { opacity: 0.92 }]} contentFit="cover" accessibilityLabel={`${lesson.petName} the puppy, used to demonstrate the lesson`} />
            <View style={styles.live}>
              <GlowDot />
              <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 11, letterSpacing: 0.7, color: '#fff' }}>LOOPING DEMO · CAPTIONS ON</Text>
            </View>
            {step === 0 && <Demo0 caption={cur.caption} />}
            {step === 1 && <Demo1 caption={cur.caption} />}
            {step === 2 && <Demo2 />}
            {step === 3 && <Demo3 />}
          </View>
          <ScrollView style={[styles.copyBox, { top: top + 60 + demoH + 20, bottom: 100 }]} contentContainerStyle={{ gap: 10 }} showsVerticalScrollIndicator={false}>
            <Animated.View key={step} entering={FadeInDown.duration(400)} style={{ gap: 10 }}>
              <Text style={styles.eyebrow}>Step {step + 1} of 4</Text>
              <Text accessibilityRole="header" style={[type.h1, { lineHeight: 28 }]}>{cur.title}</Text>
              <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 15, lineHeight: 23, color: colors.text2 }}>{cur.body}</Text>
              <View style={styles.comfort}>
                <HeartGlyph color="#4E6651" size={18} />
                <Text style={{ flex: 1, fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 19.5, color: colors.sageDark }}>{cur.comfort}</Text>
              </View>
            </Animated.View>
          </ScrollView>
          <View style={styles.footer}>
            <Pressable accessibilityRole="button" accessibilityLabel="Previous step" onPress={() => setStep(Math.max(0, step - 1))} style={styles.prev}>
              <ChevronLeft size={20} />
            </Pressable>
            <Button label={step === 3 ? 'Quick check' : 'Next step'} flex onPress={() => (step === 3 ? (setPhase('quiz'), setQ(0), setAnswer(null)) : setStep(step + 1))} />
          </View>
        </>
      )}

      {phase === 'quiz' && (
        <Quiz
          key={q}
          top={top}
          lesson={lesson}
          q={q}
          answer={answer}
          correct={correct}
          burst={quizBurst}
          reduce={reduce}
          onAnswer={(i) => {
            if (answered) return;
            setAnswer(i);
            const right = i === quiz.right;
            Haptics.notificationAsync(right ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning).catch(() => {});
            if (right) {
              setQuizBurst(true);
              setTimeout(() => setQuizBurst(false), 1100);
            }
          }}
          onNext={() => {
            if (q === lesson.quiz.length - 1) setPhase('practice');
            else {
              setQ(q + 1);
              setAnswer(null);
            }
          }}
        />
      )}

      {phase === 'practice' && (
        <Practice top={top} lesson={lesson} reps={reps} setReps={setReps} reduce={reduce} onHelp={() => setHelp(true)} onFinish={() => setPhase('done')} />
      )}

      {phase === 'done' && <Done top={top} lesson={lesson} reps={reps} />}

      <BottomSheet visible={help} onClose={() => setHelp(false)} title="That’s completely normal">
        <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 21, color: colors.text2 }}>Most puppies need several short sessions. Pick what you’re seeing:</Text>
        {lesson.tips.map((t) => (
          <View key={t.q} style={styles.tip}>
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal }}>{t.q}</Text>
            <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 19.5, color: colors.text2 }}>{t.a}</Text>
          </View>
        ))}
        <Button label="Try again" variant="dark" height={52} fontSize={15} onPress={() => setHelp(false)} />
        <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 12, textAlign: 'center', color: colors.text3 }}>Still stuck? Your trainer can help at the next session.</Text>
      </BottomSheet>
    </View>
  );
}

/* ---------- step demos ---------- */

function Caption({ text }: { text: string }) {
  if (!text) return null;
  return (
    <Animated.View entering={FadeInDown.duration(500).delay(300)} style={styles.caption}>
      <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.charcoal }}>{text}</Text>
    </Animated.View>
  );
}

function Demo0({ caption }: { caption: string }) {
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

function Demo1({ caption }: { caption: string }) {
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

function Demo2() {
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
          <View key={l} style={[styles.lit, { backgroundColor: i === lit ? colors.coral : 'rgba(255,255,255,.9)', transform: [{ scale: i === lit ? 1.06 : 1 }] }]}>
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: i === lit ? '#fff' : colors.charcoal }}>{l}</Text>
          </View>
        ))}
      </View>
    </>
  );
}

function Demo3() {
  const stats = [['2 min', 'per session'], ['3×', 'a day'], ['End', 'on a win']];
  return (
    <Animated.View entering={FadeInDown.duration(500).delay(200)} style={styles.stats}>
      {stats.map(([a, b]) => (
        <View key={a} style={styles.stat}>
          <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 18, color: colors.charcoal }}>{a}</Text>
          <Text style={{ fontFamily: fonts.bodyBold, fontSize: 11, color: colors.text3 }}>{b}</Text>
        </View>
      ))}
    </Animated.View>
  );
}

function GlowDot() {
  const p = useLoop(1400, 0);
  const s = useAnimatedStyle(() => ({ opacity: 0.95 - 0.4 * Math.sin(p.value * Math.PI), transform: [{ scale: 1 + 0.25 * Math.sin(p.value * Math.PI) }] }));
  return <Animated.View style={[{ width: 7, height: 7, borderRadius: 4, backgroundColor: colors.pink }, s]} />;
}

function HeartGlyph({ color = colors.coral, size = 16 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill={color === colors.coral ? color : 'none'} stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />
    </Svg>
  );
}

/* ---------- quiz ---------- */

function Quiz({ top, lesson, q, answer, correct, burst, reduce, onAnswer, onNext }: {
  top: number; lesson: LessonContent; q: number; answer: number | null; correct: boolean; burst: boolean; reduce: boolean; onAnswer: (i: number) => void; onNext: () => void;
}) {
  const quiz = lesson.quiz[q];
  const { height: winH } = useWindowDimensions();
  const answered = answer !== null;
  const x = useSharedValue(0);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (answered && !correct && !reduce) {
      x.value = withSequence(withTiming(-10, { duration: 90 }), withTiming(9, { duration: 90 }), withTiming(-6, { duration: 90 }), withTiming(4, { duration: 90 }), withTiming(0, { duration: 90 }));
    }
  }, [answered, correct, reduce, x]);
  const card = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }, { rotate: `${x.value > 40 ? x.value / 20 : 0}deg` }], opacity: x.value > 40 ? Math.max(0, 1 - (x.value - 40) / 300) : 1 }));

  const next = () => {
    if (!answered || leaving) return;
    if (reduce) return onNext();
    setLeaving(true);
    x.value = withTiming(450, { duration: 340, easing: Easing.in(Easing.quad) }, (f) => {
      if (f) runOnJS(onNext)();
    });
  };

  return (
    <View style={[styles.quizWrap, { top: top + 66 }]}>
      <Text style={styles.eyebrow}>Quick check · {q + 1} of {lesson.quiz.length}</Text>
      <View style={{ flex: 1 }}>
        <View style={{ position: 'absolute', left: 16, right: 16, top: 16, bottom: 0, borderRadius: 28, backgroundColor: colors.border }} />
        <Animated.View entering={reduce ? undefined : ZoomIn.duration(450)} style={[styles.quizCard, { borderColor: answered ? (correct ? colors.sage : colors.gold) : 'transparent' }, card]}>
          <ScrollView contentContainerStyle={{ gap: 12 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <Image source={petImages.bella} style={{ width: '100%', height: winH < 700 ? 90 : 170, borderRadius: 20 }} contentFit="cover" accessibilityLabel="" />
          <Text style={{ fontFamily: fonts.heading, fontSize: 19, lineHeight: 25, color: colors.charcoal }}>{quiz.text}</Text>
          {quiz.options.map((t, i) => {
            const isRight = i === quiz.right;
            const chosen = answer === i;
            const bg = !answered ? colors.cream : isRight ? colors.sageLight : chosen ? colors.goldTint : colors.cream;
            const bd = !answered ? colors.border : isRight ? colors.sage : chosen ? colors.gold : colors.border;
            return (
              <Pressable
                key={t}
                accessibilityRole="button"
                accessibilityLabel={`${i === 0 ? 'A' : 'B'}: ${t}`}
                disabled={answered}
                onPress={() => onAnswer(i)}
                style={[styles.option, { backgroundColor: bg, borderColor: bd }]}
              >
                <View style={[styles.letter, { backgroundColor: answered && isRight ? colors.sage : '#fff' }]}>
                  <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: answered && isRight ? '#fff' : colors.text2 }}>{i === 0 ? 'A' : 'B'}</Text>
                </View>
                <Text style={{ flex: 1, fontFamily: fonts.bodyBold, fontSize: 15, color: colors.charcoal }}>{t}</Text>
              </Pressable>
            );
          })}
          {answered ? (
            <Animated.View entering={FadeInDown.duration(350)} style={[styles.feedback, { backgroundColor: correct ? colors.sageLight : colors.goldTint }]} accessibilityLiveRegion="polite">
              <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: correct ? colors.sageDark : colors.goldDark }}>{correct ? 'Spot on!' : 'Close! Here’s the trick'}</Text>
              <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 19, color: correct ? colors.sageDark : colors.goldDark }}>{quiz.why}</Text>
            </Animated.View>
          ) : null}
          </ScrollView>
          <PawBurst active={burst} count={12} spread={70} top="40%" />
        </Animated.View>
      </View>
      <Button
        label={q === lesson.quiz.length - 1 ? 'Start practice' : 'Next question'}
        disabled={!answered}
        onPress={next}
        style={!answered ? { backgroundColor: colors.border } : null}
        textStyle={!answered ? { color: colors.text3 } : null}
      />
    </View>
  );
}

/* ---------- practice ---------- */

function Practice({ top, lesson, reps, setReps, reduce, onHelp, onFinish }: {
  top: number; lesson: LessonContent; reps: number; setReps: (n: number) => void; reduce: boolean; onHelp: () => void; onFinish: () => void;
}) {
  const goal = reps >= lesson.goalReps;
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
      <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal }}>Goal: {lesson.goalReps} good sits · session 1 of 3 today</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {Array.from({ length: lesson.goalReps }, (_, i) => (
          <View key={i} style={{ width: 34, height: 8, borderRadius: 8, backgroundColor: i < reps ? colors.sage : colors.border }} />
        ))}
      </View>
      <View style={{ width: 260, height: 260, alignItems: 'center', justifyContent: 'center', marginTop: 6 }}>
        <Animated.View style={[StyleSheet.absoluteFill, { borderRadius: 130, backgroundColor: colors.sageLight }, reduce ? null : breathStyle]} />
        <Svg width={220} height={220} viewBox="0 0 220 220" style={{ position: 'absolute' }} pointerEvents="none">
          <Circle cx={110} cy={110} r={96} fill="none" stroke="#fff" strokeWidth={14} />
          <AnimatedCircle cx={110} cy={110} r={96} fill="none" stroke={colors.coral} strokeWidth={14} strokeLinecap="round" strokeDasharray={CIRC} animatedProps={ringProps} rotation={-90} origin="110, 110" />
        </Svg>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Press and hold when Bella sits"
          accessibilityHint="Or double tap to log one good sit"
          accessibilityActions={[{ name: 'activate', label: 'Log one good sit' }]}
          onAccessibilityAction={() => addRep(false)}
          onPressIn={start}
          onPressOut={stop}
          {...webKeys}
          style={[styles.holdBtn, { transform: [{ scale: holding ? 0.94 : 1 }] }]}
        >
          <Animated.Text key={reps} entering={reduce ? undefined : ZoomIn.duration(400)} style={{ fontFamily: fonts.heading, fontSize: 58, color: colors.charcoal }}>{reps}</Animated.Text>
          <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.text3 }}>{holding ? 'Keep holding…' : 'Hold when she sits'}</Text>
        </Pressable>
        {plus ? (
          <Animated.View entering={FadeInDown.duration(200)} exiting={FadeOutUp.duration(300)} style={styles.plus}>
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: '#fff' }}>+1 good sit</Text>
          </Animated.View>
        ) : null}
        <PawBurst active={burst} count={12} spread={70} />
      </View>
      <Text accessibilityLiveRegion="polite" style={{ fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 21, color: colors.text2, textAlign: 'center', maxWidth: 300 }}>
        {goal ? 'Goal reached! Finish now while Bella is still keen.' : 'Breathe with the circle. Press and hold the button each time Bella sits.'}
      </Text>
      <View style={{ width: '100%', flexDirection: 'row', gap: 10, marginTop: 'auto' }}>
        <Button label="It’s not working" variant="light" flex height={52} fontSize={15} onPress={onHelp} />
        <Button label="Finish session" flex height={52} fontSize={15} onPress={onFinish} />
      </View>
    </Animated.View>
  );
}

/* ---------- done ---------- */

function Done({ top, lesson, reps }: { top: number; lesson: LessonContent; reps: number }) {
  const text = reps > 0
    ? `${lesson.petName} sat ${reps} ${reps === 1 ? 'time' : 'times'} this session and earned the Sit Star stamp.`
    : 'Every session counts, even the wobbly ones. Sit Star stamp earned.';
  return (
    <ScrollView style={[styles.done, { top: top + 68 }]} contentContainerStyle={{ alignItems: 'center', gap: 14, paddingBottom: 32, flexGrow: 1 }}>
      <View style={{ width: 150, height: 150, alignItems: 'center', justifyContent: 'center' }}>
        <RingStamp size={140} color={colors.coral} rot={-6} delay={100} borderWidth={4} accessibilityLabel="Sit Star stamp earned">
          <StampInner size={114} color={colors.coral} title={lesson.stampName} sub="NOV 27 · BELLA" titleSize={17} subSize={11} />
        </RingStamp>
        <PawBurst active count={16} spread={120} delay={350} />
      </View>
      <Animated.Text entering={FadeInDown.duration(500).delay(700)} style={styles.eyebrow}>New passport stamp</Animated.Text>
      <Animated.Text entering={FadeInDown.duration(500).delay(800)} accessibilityRole="header" style={[type.h1, { fontSize: 24 }]}>Lovely work, Maya</Animated.Text>
      <Animated.Text entering={FadeInDown.duration(500).delay(900)} style={{ fontFamily: fonts.bodyMedium, fontSize: 15, lineHeight: 23, color: colors.text2, textAlign: 'center' }}>{text}</Animated.Text>
      <Animated.View entering={FadeInDown.duration(500).delay(1000)} style={{ width: '100%', flexDirection: 'row', gap: 10 }}>
        <View style={[styles.statBox, { backgroundColor: colors.pinkTint }]}>
          <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 12, color: colors.coralPressed }}>Learn ring</Text>
          <Text style={{ fontFamily: fonts.heading, fontSize: 20, color: colors.charcoal }}>60% → 80%</Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.sageLight }]}>
          <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 12, color: colors.sageDark }}>Path progress</Text>
          <Text style={{ fontFamily: fonts.heading, fontSize: 20, color: colors.charcoal }}>3 of 8</Text>
        </View>
      </Animated.View>
      <Animated.Text entering={FadeInDown.duration(500).delay(1100)} style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3, textAlign: 'center' }}>
        Added to Bella’s timeline. Her trainer will see it before the next session.
      </Animated.Text>
      <View style={{ marginTop: 'auto', width: '100%', flexDirection: 'row', gap: 10 }}>
        <Button label="See passport" variant="outline" flex fontSize={15} onPress={() => go('/passport')} />
        <Button label="Back to Home" flex fontSize={15} onPress={() => go('/')} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.cream },
  header: { position: 'absolute', left: 20, right: 20, flexDirection: 'row', alignItems: 'center', gap: 12, zIndex: 3 },
  progTrack: { height: 10, borderRadius: 10, backgroundColor: colors.border, overflow: 'hidden' },
  progFill: { position: 'absolute', left: 0, top: 0, bottom: 0, borderRadius: 10, backgroundColor: colors.coral },
  demo: { position: 'absolute', left: 20, right: 20, height: 330, borderRadius: 28, overflow: 'hidden', backgroundColor: colors.charcoal },
  live: { position: 'absolute', left: 14, top: 14, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(35,35,38,.72)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6 },
  caption: { position: 'absolute', alignSelf: 'center', bottom: 16, backgroundColor: 'rgba(255,255,255,.95)', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 },
  litRow: { position: 'absolute', left: 12, right: 12, bottom: 14, flexDirection: 'row', gap: 8 },
  lit: { flex: 1, alignItems: 'center', borderRadius: 999, paddingVertical: 9 },
  stats: { position: 'absolute', left: 14, right: 14, bottom: 14, flexDirection: 'row', gap: 8 },
  stat: { flex: 1, backgroundColor: 'rgba(255,255,255,.95)', borderRadius: 16, paddingVertical: 10, paddingHorizontal: 8, alignItems: 'center', gap: 2 },
  copyBox: { position: 'absolute', left: 24, right: 24 },
  eyebrow: { fontFamily: fonts.bodyXBold, fontSize: 12, letterSpacing: 1.2, textTransform: 'uppercase', color: colors.coral },
  comfort: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', backgroundColor: colors.sageLight, borderRadius: 16, paddingVertical: 12, paddingHorizontal: 14 },
  footer: { position: 'absolute', left: 20, right: 20, bottom: 32, flexDirection: 'row', gap: 10 },
  prev: { width: 56, height: 56, borderRadius: 28, borderWidth: 1.5, borderColor: colors.borderStrong, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  quizWrap: { position: 'absolute', left: 20, right: 20, bottom: 32, gap: 16 },
  quizCard: { ...StyleSheet.absoluteFill, bottom: 16, backgroundColor: '#fff', borderRadius: 28, padding: 14, gap: 12, borderWidth: 2, overflow: 'hidden' },
  option: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, paddingHorizontal: 14, borderRadius: 16, borderWidth: 2 },
  letter: { width: 30, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  feedback: { borderRadius: 16, paddingVertical: 12, paddingHorizontal: 14, gap: 4 },
  practice: { position: 'absolute', left: 20, right: 20, bottom: 32, alignItems: 'center', gap: 14 },
  holdBtn: { width: 168, height: 168, borderRadius: 84, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', gap: 2 },
  plus: { position: 'absolute', top: 18, backgroundColor: colors.charcoal, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  done: { position: 'absolute', left: 24, right: 24, bottom: 0 },
  statBox: { flex: 1, borderRadius: radius.lg, padding: 14, gap: 2 },
  tip: { backgroundColor: '#fff', borderRadius: 16, padding: 14, gap: 4 },
});
