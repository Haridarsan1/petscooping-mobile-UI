import React, { useEffect, useRef, useState } from 'react';
import { ScreenSkeleton } from '../../src/components/ScreenSkeleton';
import { StyleSheet, View } from 'react-native';
import { AnimatedPressable as Pressable } from '../../src/components/motion/AnimatedPressable';
import { Text } from '../../src/components/ScaledText';
import Animated, { FadeIn, FadeInDown, ZoomIn, runOnJS, useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import { BackButton } from '../../src/components/BackButton';
import { Button } from '../../src/components/Button';
import { ChevronLeft, ChevronRight } from '../../src/components/Icons';
import { RingStamp } from '../../src/components/RingStamp';
import { api } from '../../src/data/api';
import { BodyPart, BodyPartKey, SwipeQuizCard } from '../../src/data/careContent';
import { petImages } from '../../src/data/images';
import { useApi } from '../../src/data/useApi';
import { go, useTopPad } from '../../src/nav';
import { colors, fonts, radius, shadows, type } from '../../src/theme';
import { useLoop } from '../../src/theme/useLoop';
import { useReduceMotion } from '../../src/theme/useReduceMotion';

const PHOTO_W = 390;
const PHOTO_H = 300;
const SWIPE = 90;

export default function BodyLanguage() {
  const top = useTopPad();
  const data = useApi<{ parts: BodyPart[]; quiz: SwipeQuizCard[] }>(() => api.getBodyLanguage(), []);
  const [tab, setTab] = useState<'explore' | 'quiz'>('explore');
  if (!data) return <ScreenSkeleton variant="detail" />;

  return (
    <View style={styles.root}>
      <View style={[styles.header, { top }]}>
        <BackButton label="Back to Care" fallback="/care" />
        <View accessibilityRole="tablist" style={styles.tabs}>
          {(['explore', 'quiz'] as const).map((t) => {
            const on = tab === t;
            return (
              <Pressable key={t} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => setTab(t)} style={[styles.tab, on ? { backgroundColor: colors.card } : null]}>
                <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: on ? colors.charcoal : colors.text3 }}>{t === 'explore' ? '1 · Explore' : '2 · Swipe quiz'}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, top: top + 60 }}>
        {tab === 'explore' ? <Explore parts={data.parts} onQuiz={() => setTab('quiz')} /> : <SwipeQuiz cards={data.quiz} />}
      </View>
    </View>
  );
}

function Explore({ parts, onQuiz }: { parts: BodyPart[]; onQuiz: () => void }) {
  const [spot, setSpot] = useState<BodyPartKey>('ears');
  const [seen, setSeen] = useState<Record<string, boolean>>({ ears: true });
  const [calm, setCalm] = useState(true);
  const [swap, setSwap] = useState(0);
  const part = parts.find((p) => p.key === spot)!;
  const info = calm ? part.calm : part.stress;
  const accent = calm ? colors.sage : colors.coral;

  return (
    <Animated.View entering={FadeIn.duration(400)} style={{ flex: 1 }}>
      <View style={{ height: PHOTO_H, overflow: 'hidden' }}>
        <Image source={petImages.milo} style={[StyleSheet.absoluteFill, calm ? null : ({ filter: 'saturate(.7) contrast(1.05)' } as object)]} contentFit="cover" accessibilityLabel="Milo the tabby cat lying on a sofa" />
        {parts.map((p) => (
          <Hotspot key={p.key} part={p} on={spot === p.key} seen={!!seen[p.key]} accent={accent} onPress={() => { setSpot(p.key); setSeen({ ...seen, [p.key]: true }); setSwap(swap + 1); Haptics.selectionAsync().catch(() => {}); }} />
        ))}
        <View style={styles.hint}>
          <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 12, color: '#fff' }}>Tap the glowing spots · {Object.keys(seen).length} of {parts.length} explored</Text>
        </View>
      </View>

      <View style={{ flex: 1, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 28, gap: 12 }}>
        <View style={[styles.mood, shadows.chip]}>
          <Pressable accessibilityRole="button" accessibilityState={{ selected: calm }} onPress={() => { setCalm(true); setSwap(swap + 1); }} style={[styles.moodBtn, calm ? { backgroundColor: colors.sage } : null]}>
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: calm ? '#fff' : colors.text2 }}>Relaxed</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityState={{ selected: !calm }} onPress={() => { setCalm(false); setSwap(swap + 1); }} style={[styles.moodBtn, !calm ? { backgroundColor: colors.coralFill } : null]}>
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: !calm ? '#fff' : colors.text2 }}>Stressed</Text>
          </Pressable>
        </View>
        <Animated.View key={swap} entering={FadeInDown.duration(350)} style={[styles.info, shadows.card]} accessibilityLiveRegion="polite">
          <View style={{ alignSelf: 'flex-start', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5, backgroundColor: calm ? colors.sageLight : colors.pinkTint }}>
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 12, color: calm ? colors.sageDark : colors.coralPressed }}>{part.name} · {calm ? 'relaxed' : 'stressed'}</Text>
          </View>
          <Text style={{ fontFamily: fonts.heading, fontSize: 18, lineHeight: 23, color: colors.charcoal }}>{info[0]}</Text>
          <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 21, color: colors.text2 }}>{info[1]}</Text>
        </Animated.View>
        <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 12, lineHeight: 18, color: colors.text3 }}>Guidance only. If behaviour changes suddenly, message your Care Coordinator or an independent licensed vet.</Text>
        <View style={{ marginTop: 'auto' }}>
          <Button label="Test yourself: swipe quiz" onPress={onQuiz} />
        </View>
      </View>
    </Animated.View>
  );
}

function Hotspot({ part, on, seen, accent, onPress }: { part: BodyPart; on: boolean; seen: boolean; accent: string; onPress: () => void }) {
  const p = useLoop(1600, 0);
  const pulsing = !(seen && !on);
  const ring = useAnimatedStyle(() => ({ opacity: pulsing ? 0.9 * (1 - p.value) : 0, transform: [{ scale: 0.8 + 1.6 * p.value }] }));
  const size = on ? 22 : 16;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Explore ${part.name}`}
      accessibilityState={{ selected: on }}
      onPress={onPress}
      style={{ position: 'absolute', left: `${((part.x - 22) / PHOTO_W) * 100}%`, top: `${((part.y - 22) / PHOTO_H) * 100}%`, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
    >
      <Animated.View style={[{ position: 'absolute', left: 10, right: 10, top: 10, bottom: 10, borderRadius: 12, borderWidth: 2, borderColor: '#fff' }, ring]} />
      <View style={{ width: size, height: size, borderRadius: size / 2, borderWidth: 3, borderColor: '#fff', backgroundColor: on ? accent : seen ? 'rgba(255,255,255,.6)' : colors.pink }} />
    </Pressable>
  );
}

function SwipeQuiz({ cards }: { cards: SwipeQuizCard[] }) {
  const reduce = useReduceMotion();
  const [i, setI] = useState(0);
  const [score, setScore] = useState(0);
  const [judged, setJudged] = useState<'right' | 'wrong' | null>(null);
  const [replay, setReplay] = useState(0);
  const [choice, setChoice] = useState<'calm' | 'stress' | null>(null);
  const [areaH, setAreaH] = useState(470);
  const dx = useSharedValue(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const finished = i >= cards.length;
  const card = cards[Math.min(i, cards.length - 1)];

  const decide = (choice: 'calm' | 'stress') => {
    if (judged || finished) return;
    const right = card.answer === choice;
    setJudged(right ? 'right' : 'wrong');
    setChoice(choice);
    if (right) setScore((s) => s + 1);
    Haptics.notificationAsync(right ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning).catch(() => {});
    const target = choice === 'calm' ? 520 : -520;
    dx.value = reduce ? 0 : withDelay(900, withTiming(target, { duration: 450 }));
    timer.current = setTimeout(() => {
      setI((n) => n + 1);
      setJudged(null);
      setChoice(null);
      dx.value = 0;
    }, 1500);
  };

  const pan = Gesture.Pan()
    .enabled(!judged)
    .activeOffsetX([-10, 10])
    .onUpdate((e) => { dx.value = e.translationX; })
    .onEnd(() => {
      if (dx.value > SWIPE) runOnJS(decide)('calm');
      else if (dx.value < -SWIPE) runOnJS(decide)('stress');
      else dx.value = reduce ? 0 : withSpring(0);
    });

  const cardStyle = useAnimatedStyle(() => ({ transform: [{ translateX: dx.value }, { rotate: `${dx.value / 18}deg` }] }));
  const calmLabel = useAnimatedStyle(() => ({ opacity: Math.max(0, Math.min(1, dx.value / 90)) }));
  const stressLabel = useAnimatedStyle(() => ({ opacity: Math.max(0, Math.min(1, -dx.value / 90)) }));

  if (finished) {
    return (
      <View style={{ flex: 1, alignItems: 'center', gap: 16, paddingTop: 30, paddingHorizontal: 20, paddingBottom: 28 }}>
        <RingStamp size={140} color={colors.sageDark} rot={-6} borderWidth={4} replayKey={replay} accessibilityLabel={`Pet reader stamp, ${score} out of 4`}>
          <View style={{ width: 114, height: 114, borderRadius: 57, borderWidth: 2, borderColor: colors.sageDark, alignItems: 'center', justifyContent: 'center', gap: 2 }}>
            <Text style={{ fontFamily: fonts.headingBold, fontSize: 22, color: colors.sageDark }}>{score}/4</Text>
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 11, color: colors.sageDark }}>PET READER</Text>
          </View>
        </RingStamp>
        <Animated.Text entering={FadeInDown.duration(500).delay(400)} accessibilityRole="header" style={[type.h1, { textAlign: 'center' }]}>
          {score >= 3 ? 'You read pets well' : 'Nice start, keep practising'}
        </Animated.Text>
        <Animated.Text entering={FadeInDown.duration(500).delay(500)} style={{ fontFamily: fonts.bodyMedium, fontSize: 15, lineHeight: 23, color: colors.text2, textAlign: 'center' }}>
          Reading small signals early helps you calm things down before stress builds. You’re one lesson closer to the Pet whisperer stamp.
        </Animated.Text>
        <Button label="Play again" variant="outline" height={52} fontSize={15} onPress={() => { setI(0); setScore(0); setJudged(null); dx.value = 0; setReplay(replay + 1); }} />
        <View style={{ marginTop: 'auto', width: '100%' }}>
          <Button label="Back to Care" onPress={() => go('/care')} />
        </View>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, paddingHorizontal: 20, paddingBottom: 28, gap: 14 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal }}>Card {i + 1} of {cards.length}</Text>
        <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.sageDark }}>{score} correct</Text>
      </View>
      <View style={{ flex: 1, minHeight: 280 }} onLayout={(e) => setAreaH(e.nativeEvent.layout.height)}>
        {i < cards.length - 1 ? <View style={{ position: 'absolute', left: 14, right: 14, top: 18, bottom: 0, borderRadius: 28, backgroundColor: colors.border }} /> : null}
        <GestureDetector gesture={pan}>
          <Animated.View key={i} entering={reduce ? undefined : ZoomIn.duration(400)} style={[styles.swipeCard, shadows.card, cardStyle]}>
            <Image source={petImages[card.image]} style={{ width: '100%', height: Math.max(90, Math.min(230, areaH - 240)), borderRadius: 20 }} contentFit="cover" accessibilityLabel="" />
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 12, letterSpacing: 1.2, textTransform: 'uppercase', color: colors.text3 }}>{card.who}</Text>
            <Text style={{ fontFamily: fonts.heading, fontSize: 19, lineHeight: 25, color: colors.charcoal }}>{card.text}</Text>
            <Animated.View style={[styles.label, { left: 22, borderColor: colors.coral, transform: [{ rotate: '-12deg' }] }, stressLabel, judged && choice === 'stress' ? { opacity: 1 } : null]}>
              <Text style={{ fontFamily: fonts.headingBold, fontSize: 16, color: colors.coral }}>STRESSED</Text>
            </Animated.View>
            <Animated.View style={[styles.label, { right: 22, borderColor: colors.sageDark, transform: [{ rotate: '12deg' }] }, calmLabel, judged && choice === 'calm' ? { opacity: 1 } : null]}>
              <Text style={{ fontFamily: fonts.headingBold, fontSize: 16, color: colors.sageDark }}>RELAXED</Text>
            </Animated.View>
            {judged ? (
              <Animated.View entering={ZoomIn.duration(350)} style={[styles.verdict, { backgroundColor: judged === 'right' ? colors.sageLight : colors.goldTint }]} accessibilityLiveRegion="polite">
                <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: judged === 'right' ? colors.sageDark : colors.goldDark }}>{judged === 'right' ? 'Spot on!' : 'Good guess, here’s the clue'}</Text>
                <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 19, color: judged === 'right' ? colors.sageDark : colors.goldDark }}>{card.why}</Text>
              </Animated.View>
            ) : null}
          </Animated.View>
        </GestureDetector>
      </View>
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center', justifyContent: 'center' }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Stressed" onPress={() => decide('stress')} style={[styles.circleBtn, { borderColor: colors.coral }]}>
          <ChevronLeft size={24} color={colors.coral} strokeWidth={2.4} />
        </Pressable>
        <Text style={{ width: 150, textAlign: 'center', fontFamily: fonts.bodyBold, fontSize: 13, color: colors.text3 }}>Drag the card, or tap. Left stressed, right relaxed.</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Relaxed" onPress={() => decide('calm')} style={[styles.circleBtn, { borderColor: colors.sage }]}>
          <ChevronRight size={24} color={colors.sageDark} strokeWidth={2.4} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.cream },
  header: { position: 'absolute', left: 20, right: 20, flexDirection: 'row', alignItems: 'center', gap: 12, zIndex: 3 },
  tabs: { flex: 1, flexDirection: 'row', backgroundColor: colors.border, borderRadius: 14, padding: 4 },
  tab: { flex: 1, height: 44, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  hint: { position: 'absolute', left: 14, bottom: 12, backgroundColor: 'rgba(35,35,38,.75)', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  mood: { flexDirection: 'row', backgroundColor: colors.card, borderRadius: 16, padding: 4 },
  moodBtn: { flex: 1, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  info: { backgroundColor: colors.card, borderRadius: radius.xl, padding: 16, gap: 8 },
  swipeCard: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 18, backgroundColor: colors.card, borderRadius: 28, padding: 14, gap: 10 },
  label: { position: 'absolute', top: 26, borderWidth: 3, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 6, backgroundColor: colors.overlay },
  verdict: { marginTop: 'auto', borderRadius: 16, paddingVertical: 12, paddingHorizontal: 14, gap: 4 },
  circleBtn: { width: 64, height: 64, borderRadius: 32, borderWidth: 2, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
});
