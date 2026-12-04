import React, { useEffect, useRef, useState } from 'react';
import { ScreenSkeleton } from '../../src/components/ScreenSkeleton';
import { ScrollView, StyleSheet, View } from 'react-native';
import { EmptyState } from '../../src/components/EmptyState';
import { useScreenState } from '../../src/data/demoState';
import { AnimatedPressable as Pressable } from '../../src/components/motion/AnimatedPressable';
import { withAccountKey } from '../../src/components/withAccountKey';
import { Text } from '../../src/components/ScaledText';
import Animated, { FadeInDown, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withTiming } from 'react-native-reanimated';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { PlayIcon } from '../../src/components/Icons';
import { Pip } from '../../src/components/pip/Pip';
import { LearningPath } from '../../src/components/juicy/LearningPath';
import { api } from '../../src/data/api';
import { CarePath, CareLesson, LessonState } from '../../src/data/careContent';
import { petImages } from '../../src/data/images';
import { useApi } from '../../src/data/useApi';
import { useHomework } from '../../src/data/moments';
import { useHouseholdId } from '../../src/data/session';
import { PetSwitcher, useCurrentPet } from '../../src/components/PetSwitcher';
import { RoutineCard } from '../../src/components/care/RoutineCard';
import { useTodayItems } from '../../src/data/careLog';
import { farewellStore } from '../../src/data/appState';
import { suggestionFor } from '../../src/data/lessonSuggest';
import type { Pet } from '../../src/data/types';
import { Redirect, useLocalSearchParams } from 'expo-router';
import { go, useTopPad } from '../../src/nav';
import { chunky, colors, fonts, radius, type } from '../../src/theme';
import { useLoop } from '../../src/theme/useLoop';
import { useReduceMotion } from '../../src/theme/useReduceMotion';
import { Badge } from '../../src/components/Badge';
import { Chip } from '../../src/components/Chip';
import { VerifiedBadge } from '../../src/components/CareTeamSheet';
import { TrainingPlanCard } from '../../src/components/health/TrainingPlanCard';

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

const KeyedCare = withAccountKey(CareHub);
/** /care now lives in Pets. A bare link goes to /pets; the Pets page opens the full learning path with ?full=1. */
export default function CareRoute() {
  const { full } = useLocalSearchParams<{ full?: string }>();
  return full ? <KeyedCare /> : <Redirect href="/pets" />;
}

function CareHub() {
  const { pet, pets, setPetId } = useCurrentPet();
  const top = useTopPad();
  if (!pet) return <ScreenSkeleton variant="care" />;
  return <CareBody key={pet.id} pet={pet} pets={pets} setPetId={setPetId} top={top} />;
}

function CareBody({ pet, pets, setPetId, top }: { pet: Pet; pets: Pet[]; setPetId: (id: string) => void; top: number }) {
  const reduce = useReduceMotion();
  const hh = useHouseholdId();
  const sug = suggestionFor(pet.id, pet.species);
  const info = { pet: pet.name, image: pet.image, path: sug.path as string, hero: { slug: sug.slug, title: sug.title, min: sug.min, href: sug.href } };
  const items = useTodayItems(pet.id);
  const quiet = !!farewellStore.use().pets[pet.id];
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
  return (
    <View style={styles.root}>
      <ScrollView ref={scroll} contentContainerStyle={{ paddingTop: top, paddingBottom: 28, gap: 18 }} showsVerticalScrollIndicator={false}>
        <Animated.View entering={FadeInDown.springify().damping(10).stiffness(170)} style={styles.header}>
          <Text accessibilityRole="header" style={[type.h1, { fontSize: 24 }]}>Care</Text>
          <PetSwitcher pets={pets} current={pet} onPick={setPetId} />
        </Animated.View>

        {quiet ? null : <RoutineCard pet={pet} items={items} />}

        <Animated.View entering={FadeInDown.springify().damping(10).stiffness(170).delay(60)}>
          <Pressable
            accessibilityRole="link"
            accessibilityLabel={`Up next, ${info.hero.min} minutes: ${info.hero.title}`}
            onPress={() => go(info.hero.href)}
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

        <TrainingPlanCard petId={pet.id} />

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
  hero: { marginHorizontal: 20, height: 160, borderRadius: 28, overflow: 'hidden', backgroundColor: colors.inverse },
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
