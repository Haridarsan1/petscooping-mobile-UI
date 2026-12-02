import React, { useEffect, useRef, useState } from 'react';
import { ScreenSkeleton } from '../../src/components/ScreenSkeleton';
import { ScrollView, StyleSheet, View } from 'react-native';
import { EmptyState } from '../../src/components/EmptyState';
import { useScreenState } from '../../src/data/demoState';
import { AnimatedPressable as Pressable } from '../../src/components/motion/AnimatedPressable';
import { withAccountKey } from '../../src/components/withAccountKey';
import { Text } from '../../src/components/ScaledText';
import Animated, { FadeInDown, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { PlayIcon } from '../../src/components/Icons';
import { Pip } from '../../src/components/pip/Pip';
import { QuestCelebration, QuestsCard } from '../../src/components/juicy/QuestsCard';
import { LearningPath } from '../../src/components/juicy/LearningPath';
import { api } from '../../src/data/api';
import { CarePath, CareLesson, LessonState } from '../../src/data/careContent';
import { petImages } from '../../src/data/images';
import { useApi } from '../../src/data/useApi';
import { useHomework } from '../../src/data/moments';
import { useHouseholdId } from '../../src/data/session';
import { go, useTopPad } from '../../src/nav';
import { chunky, colors, fonts, radius, type } from '../../src/theme';
import { useLoop } from '../../src/theme/useLoop';
import { useReduceMotion } from '../../src/theme/useReduceMotion';
import { Badge } from '../../src/components/Badge';
import { Chip } from '../../src/components/Chip';
import { VerifiedBadge } from '../../src/components/CareTeamSheet';
import { TrainingPlanCard } from '../../src/components/health/TrainingPlanCard';

const CARE_HOME = {
  rivera: { pet: 'Bella', image: 'bella' as const, learn: 60, path: 'puppy', hero: { slug: 'sit', title: 'Teach “Sit”', min: 3 } },
  lee: { pet: 'Pepper', image: 'pepper' as const, learn: 40, path: 'senior', hero: { slug: 'gentle-play', title: 'Gentle play', min: 4 } },
};
const NODE = 48;
const GAP = 10;
const TAG: Record<LessonState, { text: string; bg: string; fg: string }> = {
  done: { text: 'Done', bg: colors.sageLight, fg: colors.sageDark },
  now: { text: 'Start', bg: colors.coralFill, fg: colors.onFill },
  next: { text: 'Next', bg: colors.surface, fg: colors.text2 },
  locked: { text: 'Locked', bg: colors.surface, fg: colors.text3 },
  goal: { text: 'Goal', bg: colors.card, fg: colors.goldDark },
};

function lessonHref(pathId: string, l: CareLesson) {
  if (l.state !== 'now') return null;
  return pathId === 'body' ? '/care/body-language' : `/care/lesson/${l.slug}`;
}

export default withAccountKey(CareHub);

function CareHub() {
  const top = useTopPad();
  const reduce = useReduceMotion();
  const hh = useHouseholdId();
  const info = CARE_HOME[hh];
  const homework = useHomework(hh);
  const paths = useApi<CarePath[]>(() => api.getCarePaths(), []);
  const [pathId, setPathId] = useState(info.path);
  const [ys, setYs] = useState<Record<number, number>>({});
  const mode = useScreenState();
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const wrapY = useRef(0);
  const nodeY = useRef<number | null>(null);
  const [focusSignal, setFocusSignal] = useState(0);
  const cur = paths?.find((p) => p.id === pathId);
  const pulse = useLoop(1800);
  const pulseStyle = useAnimatedStyle(() => ({ opacity: 0.5 * (1 - pulse.value), transform: [{ scale: 1 + 0.55 * pulse.value }] }));

  if (!paths || mode === 'loading') return <ScreenSkeleton variant="care" />;
  if (mode === 'empty' || !cur) return <View style={styles.root}><View style={{ paddingTop: top + 40 }}><EmptyState title="No lessons yet" body={`Lessons for ${info.pet} will show up here.`} action="Ask your care team" onAction={() => go('/chat')} /></View></View>;

  const n = cur.lessons.length;
  const doneN = cur.lessons.filter((l) => l.state === 'done').length;
  const nowIdx = cur.lessons.findIndex((l) => l.state === 'now');
  const reach = nowIdx >= 0 ? nowIdx : doneN;
  // Quest "Show the current lesson": switch to the learner's own path if needed, scroll the winding path to the current node and pulse it
  const showCurrent = () => {
    if (cur.id !== info.path) { setPathId(info.path); }
    const go_ = () => {
      if (nodeY.current !== null) scroll.current?.scrollTo({ y: Math.max(0, wrapY.current + nodeY.current - 170), animated: !reduce });
      setFocusSignal((n) => n + 1);
    };
    setTimeout(go_, cur.id !== info.path ? 250 : 0);
  };

  return (
    <View style={styles.root}>
      <ScrollView ref={scroll} contentContainerStyle={{ paddingTop: top, paddingBottom: 28, gap: 18 }} showsVerticalScrollIndicator={false}>
        <Animated.View entering={FadeInDown.springify().damping(10).stiffness(170)} style={styles.header}>
          <View style={{ gap: 2 }}>
            <Text style={{ fontFamily: fonts.bodySemi, fontSize: 14, color: colors.text3 }}>Learning with {info.pet}</Text>
            <Text accessibilityRole="header" style={[type.h1, { fontSize: 24 }]}>Care</Text>
          </View>
          <Badge accessibilityLabel={`Learn ring ${info.learn} percent`} label={`Learn ${info.learn}%`} tone="coral" icon={<Svg width={22} height={22} viewBox="0 0 36 36">
              <Circle cx={18} cy={18} r={14} fill="none" stroke={colors.pinkTint} strokeWidth={5} />
              <Circle cx={18} cy={18} r={14} fill="none" stroke={colors.coral} strokeWidth={5} strokeLinecap="round" strokeDasharray="88" strokeDashoffset={88 * (1 - info.learn / 100)} rotation={-90} origin="18, 18" />
            </Svg>} />
        </Animated.View>

        <Animated.View entering={FadeInDown.springify().damping(10).stiffness(170).delay(60)}>
          <Pressable
            accessibilityRole="link"
            accessibilityLabel={`Up next, ${info.hero.min} minutes: ${info.hero.title}`}
            onPress={() => go(`/care/lesson/${info.hero.slug}`)}
            style={[styles.hero, chunky]}
          >
            <Image source={petImages[info.image]} style={StyleSheet.absoluteFill} contentFit="cover" accessibilityLabel={info.pet} />
            <LinearGradient colors={['rgba(35,35,38,0)', 'rgba(35,35,38,.82)']} locations={[0.3, 1]} style={StyleSheet.absoluteFill} />
            <Badge label={`Up next · ${info.hero.min} min`} tone="light" style={styles.upNext} />
            <View style={{ position: 'absolute', left: 18, right: 90, bottom: 22, gap: 4 }}>
              <Text style={{ fontFamily: fonts.heading, fontSize: 22, color: colors.onFill }}>{info.hero.title}</Text>
            </View>
            <View style={styles.playWrap}>
              <Animated.View style={[StyleSheet.absoluteFill, { borderRadius: 30, backgroundColor: colors.coralFill }, reduce ? { opacity: 0 } : pulseStyle]} />
              <View style={styles.play}><PlayIcon size={22} /></View>
            </View>
          </Pressable>
        </Animated.View>

        <View style={{ marginHorizontal: 20 }}><QuestsCard petName={info.pet} onLessonPress={showCurrent} /></View>

        <TrainingPlanCard petId={info.pet.toLowerCase()} />

        {homework.length > 0 ? (
          <Animated.View entering={reduce ? undefined : FadeInDown.springify().damping(10).stiffness(170).delay(90)} style={{ marginHorizontal: 20, gap: 8 }}>
            <Text accessibilityRole="header" style={{ fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.charcoal }}>Assigned by your trainer</Text>
            <VerifiedBadge staffId="trainer-t01" />
            {homework.map((h) => (
              <Pressable key={h.id} accessibilityRole="link" accessibilityLabel={`${h.title}. Homework assigned by your trainer.${h.note ? ` Note: ${h.note}.` : ''}`} onPress={() => go(`/care/lesson/${h.slug}`)} style={styles.homework}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.charcoal }}>{h.title}</Text>
                  <Text numberOfLines={2} style={{ fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 18, color: colors.goldDark }}>{h.note || h.from}</Text>
                </View>
                <Badge label="Start" tone="dark" />
              </Pressable>
            ))}
          </Animated.View>
        ) : null}

        <Animated.View entering={FadeInDown.springify().damping(10).stiffness(170).delay(120)}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 20, paddingVertical: 2 }}>
            {paths.map((p) => {
              const on = p.id === pathId;
              return (
                <Chip key={p.id} label={p.label} selected={on} onPress={() => { setYs({}); setPathId(p.id); }} />
              );
            })}
          </ScrollView>
        </Animated.View>

        <View style={{ marginHorizontal: 20, gap: 4 }} onLayout={(e) => { wrapY.current = e.nativeEvent.layout.y; }}>
          <View style={[styles.chapter, { backgroundColor: cur.id === 'senior' ? colors.sky : cur.id === 'body' ? colors.purple : colors.leaf, borderBottomColor: cur.id === 'senior' ? colors.skyLip : cur.id === 'body' ? colors.purpleLip : colors.leafLip }]}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text accessibilityRole="header" style={{ fontFamily: fonts.headingBold, fontSize: 22, color: colors.onFill }}>{cur.label}</Text>
              <Text style={{ fontFamily: fonts.bodyBold, fontSize: 15, color: colors.onFill }}>{doneN} of {n - 1} lessons</Text>
            </View>
            <Pip state="proud" size={64} />
          </View>
          <LearningPath pathId={cur.id} lessons={cur.lessons} hue={cur.id === 'senior' ? 'sky' : cur.id === 'body' ? 'purple' : 'leaf'} hrefFor={(l) => lessonHref(cur.id, l)} focusSignal={focusSignal} onNowY={(y) => { nodeY.current = y; }} />
        </View>

        <Animated.View entering={FadeInDown.springify().damping(10).stiffness(170).delay(300)} style={{ marginHorizontal: 20, flexDirection: 'row', gap: 12 }}>
          <Pressable accessibilityRole="link" accessibilityLabel="Read their body language" onPress={() => go('/care/body-language')} style={[styles.tile, { backgroundColor: colors.inverse }]}>
            <Image source={petImages.milo} style={[StyleSheet.absoluteFill, { opacity: 0.55 }]} contentFit="cover" accessibilityLabel="" />
            <PulseDot />
            <View style={{ position: 'absolute', left: 14, right: 14, bottom: 14, gap: 2 }}>
              <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.onFill }}>Read their body language</Text>
            </View>
          </Pressable>
          <Pressable accessibilityRole="link" accessibilityLabel="Ask your care team" onPress={() => go('/chat')} style={[styles.tile, { backgroundColor: colors.sageLight, padding: 14, justifyContent: 'space-between' }]}>
            <View style={{ gap: 6 }}>
              <FloatBubble delay={0} style={{ alignSelf: 'flex-start', backgroundColor: colors.card, borderRadius: 14, borderBottomLeftRadius: 4 }} text="She pulls on the leash…" color={colors.charcoal} />
              <FloatBubble delay={1500} style={{ alignSelf: 'flex-end', backgroundColor: colors.sage, borderRadius: 14, borderBottomRightRadius: 4 }} text="Try this tonight" color={colors.onFill} />
            </View>
            <View style={{ gap: 2 }}>
              <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.charcoal }}>Ask your care team</Text>
            </View>
          </Pressable>
        </Animated.View>
      </ScrollView>
      <QuestCelebration petName={info.pet} />
    </View>
  );
}

function PulseDot() {
  const p = useLoop(1600);
  const ring = useAnimatedStyle(() => ({ opacity: 0.5 * (1 - p.value), transform: [{ scale: 1 + 1.2 * p.value }] }));
  return (
    <View style={{ position: 'absolute', left: '50%', top: '34%', width: 14, height: 14, marginLeft: -7 }}>
      <Animated.View style={[StyleSheet.absoluteFill, { borderRadius: 7, backgroundColor: colors.pink }, ring]} />
      <View style={{ flex: 1, borderRadius: 7, backgroundColor: colors.pink, borderWidth: 3, borderColor: colors.onFill }} />
    </View>
  );
}

function FloatBubble({ text, color, style, delay }: { text: string; color: string; style: object; delay: number }) {
  const reduce = useReduceMotion();
  const y = useSharedValue(0);
  useEffect(() => {
    if (reduce) return;
    y.value = withDelay(delay, withRepeat(withTiming(-5, { duration: 1500 }), -1, true));
  }, [reduce, delay, y]);
  const s = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  return (
    <Animated.View style={[{ paddingHorizontal: 10, paddingVertical: 8 }, style, s]}>
      <Text style={{ fontFamily: fonts.bodyBold, fontSize: 13, color }}>{text}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  homework: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.goldTint, borderRadius: radius.lg, padding: 14, borderWidth: 1.5, borderColor: colors.gold },
  hwTag: { minHeight: 44, minWidth: 64, borderRadius: 22, backgroundColor: colors.inverse, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14 },
  root: { flex: 1, backgroundColor: colors.cream },
  header: { paddingHorizontal: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  learnPill: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.card, borderRadius: 999, paddingVertical: 6, paddingLeft: 6, paddingRight: 12 },
  hero: { marginHorizontal: 20, height: 210, borderRadius: 28, overflow: 'hidden', backgroundColor: colors.inverse },
  upNext: { position: 'absolute', left: 18, top: 16 },
  playWrap: { position: 'absolute', right: 18, bottom: 18, width: 60, height: 60 },
  play: { width: 60, height: 60, borderRadius: 30, backgroundColor: colors.coralFill, alignItems: 'center', justifyContent: 'center' },
  pathChip: { height: 44, paddingHorizontal: 16, borderRadius: 999, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  spineBase: { position: 'absolute', left: 23, width: 3, borderRadius: 3, backgroundColor: colors.border },
  spine: { position: 'absolute', left: 23, width: 3, borderRadius: 3, overflow: 'hidden' },
  node: { width: NODE, height: NODE, borderRadius: NODE / 2, alignItems: 'center', justifyContent: 'center' },
  lessonCard: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, borderRadius: radius.lg },
  chapter: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 22, padding: 18, borderBottomWidth: 5, marginBottom: 6 },
  tile: { flex: 1, height: 170, borderRadius: 24, overflow: 'hidden' },
});
