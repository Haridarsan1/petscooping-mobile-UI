import React, { useEffect, useState } from 'react';
import { ScreenSkeleton } from '../../src/components/ScreenSkeleton';
import { ScrollView, StyleSheet, View } from 'react-native';
import { AnimatedPressable as Pressable } from '../../src/components/motion/AnimatedPressable';
import { withAccountKey } from '../../src/components/withAccountKey';
import { Text } from '../../src/components/ScaledText';
import Animated, { FadeInDown, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { CheckIcon, PlayIcon } from '../../src/components/Icons';
import { api } from '../../src/data/api';
import { CarePath, CareLesson, LessonState } from '../../src/data/careContent';
import { petImages } from '../../src/data/images';
import { useApi } from '../../src/data/useApi';
import { useHomework } from '../../src/data/moments';
import { useHouseholdId } from '../../src/data/session';
import { go, useTopPad } from '../../src/nav';
import { colors, fonts, radius, shadows, type } from '../../src/theme';
import { useLoop } from '../../src/theme/useLoop';
import { useReduceMotion } from '../../src/theme/useReduceMotion';

const CARE_HOME = {
  rivera: { pet: 'Bella', image: 'bella' as const, learn: 60, path: 'puppy', hero: { slug: 'sit', title: 'Teach “Sit”', min: 3 } },
  lee: { pet: 'Pepper', image: 'pepper' as const, learn: 40, path: 'senior', hero: { slug: 'gentle-play', title: 'Gentle play', min: 4 } },
};
const NODE = 48;
const GAP = 10;
const TAG: Record<LessonState, { text: string; bg: string; fg: string }> = {
  done: { text: 'Done', bg: colors.sageLight, fg: colors.sageDark },
  now: { text: 'Start', bg: colors.coralFill, fg: '#fff' },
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
  const cur = paths?.find((p) => p.id === pathId);
  const pulse = useLoop(1800);
  const pulseStyle = useAnimatedStyle(() => ({ opacity: 0.5 * (1 - pulse.value), transform: [{ scale: 1 + 0.55 * pulse.value }] }));

  if (!paths || !cur) return <ScreenSkeleton />;

  const n = cur.lessons.length;
  const doneN = cur.lessons.filter((l) => l.state === 'done').length;
  const nowIdx = cur.lessons.findIndex((l) => l.state === 'now');
  const reach = nowIdx >= 0 ? nowIdx : doneN;

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={{ paddingTop: top, paddingBottom: 28, gap: 18 }} showsVerticalScrollIndicator={false}>
        <Animated.View entering={FadeInDown.duration(500)} style={styles.header}>
          <View style={{ gap: 2 }}>
            <Text style={{ fontFamily: fonts.bodySemi, fontSize: 13, color: colors.text3 }}>Learning with {info.pet}</Text>
            <Text accessibilityRole="header" style={[type.h1, { fontSize: 24 }]}>Care</Text>
          </View>
          <View style={[styles.learnPill, shadows.chip]} accessible accessibilityLabel={`Learn ring ${info.learn} percent`}>
            <Svg width={30} height={30} viewBox="0 0 36 36">
              <Circle cx={18} cy={18} r={14} fill="none" stroke="#FBE9EC" strokeWidth={5} />
              <Circle cx={18} cy={18} r={14} fill="none" stroke={colors.coral} strokeWidth={5} strokeLinecap="round" strokeDasharray="88" strokeDashoffset={88 * (1 - info.learn / 100)} rotation={-90} origin="18, 18" />
            </Svg>
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.charcoal }}>Learn {info.learn}%</Text>
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.duration(500).delay(60)}>
          <Pressable
            accessibilityRole="link"
            accessibilityLabel={`Up next, ${info.hero.min} minutes: ${info.hero.title}. Animated steps, quick check, practice.`}
            onPress={() => go(`/care/lesson/${info.hero.slug}`)}
            style={[styles.hero, shadows.card]}
          >
            <Image source={petImages[info.image]} style={StyleSheet.absoluteFill} contentFit="cover" accessibilityLabel={info.pet} />
            <LinearGradient colors={['rgba(35,35,38,0)', 'rgba(35,35,38,.82)']} locations={[0.3, 1]} style={StyleSheet.absoluteFill} />
            <View style={styles.upNext}><Text style={{ fontFamily: fonts.bodyXBold, fontSize: 12, color: colors.charcoal }}>Up next · {info.hero.min} min</Text></View>
            <View style={{ position: 'absolute', left: 18, right: 90, bottom: 18, gap: 4 }}>
              <Text style={{ fontFamily: fonts.heading, fontSize: 22, color: '#fff' }}>{info.hero.title}</Text>
              <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.border }}>Animated steps · quick check · practice</Text>
            </View>
            <View style={styles.playWrap}>
              <Animated.View style={[StyleSheet.absoluteFill, { borderRadius: 30, backgroundColor: colors.coralFill }, reduce ? { opacity: 0 } : pulseStyle]} />
              <View style={styles.play}><PlayIcon size={22} /></View>
            </View>
          </Pressable>
        </Animated.View>

        {homework.length > 0 ? (
          <Animated.View entering={reduce ? undefined : FadeInDown.duration(500).delay(90)} style={{ marginHorizontal: 20, gap: 8 }}>
            <Text accessibilityRole="header" style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal }}>Assigned by your trainer</Text>
            {homework.map((h) => (
              <Pressable key={h.id} accessibilityRole="link" accessibilityLabel={`${h.title}. Homework assigned by your trainer.${h.note ? ` Note: ${h.note}.` : ''}`} onPress={() => go(`/care/lesson/${h.slug}`)} style={styles.homework}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal }}>{h.title}</Text>
                  <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 12.5, lineHeight: 18, color: colors.goldDark }}>{h.note || 'Homework from your trainer'}</Text>
                  <Text style={{ fontFamily: fonts.bodyBold, fontSize: 11.5, color: colors.goldDark }}>{h.from} · {h.time}</Text>
                </View>
                <View style={styles.hwTag}><Text style={{ fontFamily: fonts.bodyXBold, fontSize: 12, color: '#fff' }}>Start</Text></View>
              </Pressable>
            ))}
          </Animated.View>
        ) : null}

        <Animated.View entering={FadeInDown.duration(500).delay(120)}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 20, paddingVertical: 2 }}>
            {paths.map((p) => {
              const on = p.id === pathId;
              return (
                <Pressable
                  key={p.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  onPress={() => { setYs({}); setPathId(p.id); }}
                  style={[styles.pathChip, { borderColor: on ? colors.charcoal : colors.border, backgroundColor: on ? colors.inverse : colors.card }]}
                >
                  <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: on ? '#fff' : colors.text2 }}>{p.label}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </Animated.View>

        <View style={{ marginHorizontal: 20, gap: 4 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', paddingBottom: 8 }}>
            <Text accessibilityRole="header" style={{ fontFamily: fonts.bodyXBold, fontSize: 17, color: colors.charcoal }}>{cur.label}</Text>
            <Text style={{ fontFamily: fonts.bodyBold, fontSize: 13, color: colors.text3 }}>{doneN} of {n - 1} lessons</Text>
          </View>
          <View style={{ gap: GAP }}>
            {ys[0] !== undefined && ys[n - 1] !== undefined ? (
              <>
                <View style={[styles.spineBase, { top: ys[0], height: ys[n - 1] - ys[0] }]} />
                <Spine key={cur.id} top={ys[0]} span={ys[reach] - ys[0]} reduce={reduce} />
              </>
            ) : null}
            {cur.lessons.map((l, i) => (
              <LessonRow key={`${cur.id}-${l.slug}`} lesson={l} index={i} href={lessonHref(cur.id, l)} reduce={reduce} onCenter={(y) => setYs((m) => (m[i] === y ? m : { ...m, [i]: y }))} />
            ))}
          </View>
        </View>

        <Animated.View entering={FadeInDown.duration(500).delay(300)} style={{ marginHorizontal: 20, flexDirection: 'row', gap: 12 }}>
          <Pressable accessibilityRole="link" accessibilityLabel="Read their body language. Tap, swipe, learn." onPress={() => go('/care/body-language')} style={[styles.tile, { backgroundColor: colors.inverse }]}>
            <Image source={petImages.milo} style={[StyleSheet.absoluteFill, { opacity: 0.55 }]} contentFit="cover" accessibilityLabel="" />
            <PulseDot />
            <View style={{ position: 'absolute', left: 14, right: 14, bottom: 14, gap: 2 }}>
              <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: '#fff' }}>Read their body language</Text>
              <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.border }}>Tap, swipe, learn</Text>
            </View>
          </Pressable>
          <Pressable accessibilityRole="link" accessibilityLabel="Ask your care team. Trainer replies in chat." onPress={() => go('/chat')} style={[styles.tile, { backgroundColor: colors.sageLight, padding: 14, justifyContent: 'space-between' }]}>
            <View style={{ gap: 6 }}>
              <FloatBubble delay={0} style={{ alignSelf: 'flex-start', backgroundColor: colors.card, borderRadius: 14, borderBottomLeftRadius: 4 }} text="She pulls on the leash…" color={colors.charcoal} />
              <FloatBubble delay={1500} style={{ alignSelf: 'flex-end', backgroundColor: colors.sage, borderRadius: 14, borderBottomRightRadius: 4 }} text="Try this tonight" color="#fff" />
            </View>
            <View style={{ gap: 2 }}>
              <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal }}>Ask your care team</Text>
              <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.sageDark }}>Trainer replies in chat</Text>
            </View>
          </Pressable>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

function Spine({ top, span, reduce }: { top: number; span: number; reduce: boolean }) {
  const g = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    g.value = reduce ? 1 : withDelay(300, withTiming(1, { duration: 1200 }));
  }, [reduce, g]);
  const style = useAnimatedStyle(() => ({ height: span * g.value }));
  return (
    <Animated.View style={[styles.spine, { top }, style]}>
      <LinearGradient colors={[colors.sage, colors.coral]} style={StyleSheet.absoluteFill} />
    </Animated.View>
  );
}

function LessonRow({ lesson: l, index, href, reduce, onCenter }: { lesson: CareLesson; index: number; href: string | null; reduce: boolean; onCenter: (y: number) => void }) {
  const now = l.state === 'now';
  const tag = TAG[l.state];
  const pulse = useLoop(1600);
  const ring = useAnimatedStyle(() => ({ opacity: 0.5 * (1 - pulse.value), transform: [{ scale: 1 + 0.6 * pulse.value }] }));
  const nodeStyle =
    l.state === 'done' ? { backgroundColor: colors.sage }
    : l.state === 'now' ? { backgroundColor: colors.coralFill }
    : l.state === 'next' ? { backgroundColor: colors.card, borderWidth: 3, borderColor: colors.borderStrong }
    : l.state === 'locked' ? { backgroundColor: colors.surface, borderWidth: 2, borderStyle: 'dashed' as const, borderColor: colors.borderStrong }
    : { backgroundColor: colors.goldTint, borderWidth: 3, borderColor: colors.gold };

  const card = (
    <View
      style={[
        styles.lessonCard,
        now
          ? { paddingVertical: 18, backgroundColor: colors.inverse, ...shadows.card }
          : l.state === 'goal'
            ? { paddingVertical: 14, backgroundColor: colors.goldTint }
            : { paddingVertical: 12, backgroundColor: colors.card, opacity: l.state === 'locked' ? 0.6 : 1 },
      ]}
    >
      <View style={{ flex: 1, gap: 2, minWidth: 0 }}>
        <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: now ? '#fff' : colors.charcoal }}>{l.title}</Text>
        <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 12, color: now ? '#fff' : colors.charcoal, opacity: 0.8 }}>{l.meta}</Text>
      </View>
      <View style={{ borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6, backgroundColor: tag.bg }}>
        <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 12, color: tag.fg }}>{tag.text}</Text>
      </View>
    </View>
  );

  return (
    <Animated.View
      entering={FadeInDown.duration(450).delay(150 + index * 60)}
      onLayout={(e) => onCenter(Math.round(e.nativeEvent.layout.y + e.nativeEvent.layout.height / 2))}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}
    >
      <View style={{ width: NODE, height: NODE, alignItems: 'center', justifyContent: 'center', zIndex: 1 }}>
        {now && !reduce ? <Animated.View style={[StyleSheet.absoluteFill, { borderRadius: NODE / 2, backgroundColor: colors.coralFill }, ring]} /> : null}
        <View style={[styles.node, nodeStyle]}>
          {l.state === 'done' ? <CheckIcon size={18} color="#fff" /> : null}
          {l.state === 'now' ? <PlayIcon size={16} /> : null}
          {l.state === 'locked' || l.state === 'next' ? (
            <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#7E7B86" strokeWidth={2.2} strokeLinecap="round">
              <Rect x={5} y={11} width={14} height={9} rx={2} />
              <Path d="M8 11V8a4 4 0 0 1 8 0v3" />
            </Svg>
          ) : null}
          {l.state === 'goal' ? (
            <Svg width={18} height={18} viewBox="0 0 24 24" fill={colors.gold}>
              <Path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z" />
            </Svg>
          ) : null}
        </View>
      </View>
      {href ? (
        <Pressable accessibilityRole="link" accessibilityLabel={`${l.title}. ${l.meta}. Start`} onPress={() => go(href)} style={{ flex: 1, minWidth: 0 }}>
          {card}
        </Pressable>
      ) : (
        <View style={{ flex: 1, minWidth: 0 }} accessible accessibilityLabel={`${l.title}. ${l.meta}. ${tag.text}`}>{card}</View>
      )}
    </Animated.View>
  );
}

function PulseDot() {
  const p = useLoop(1600);
  const ring = useAnimatedStyle(() => ({ opacity: 0.5 * (1 - p.value), transform: [{ scale: 1 + 1.2 * p.value }] }));
  return (
    <View style={{ position: 'absolute', left: '50%', top: '34%', width: 14, height: 14, marginLeft: -7 }}>
      <Animated.View style={[StyleSheet.absoluteFill, { borderRadius: 7, backgroundColor: colors.pink }, ring]} />
      <View style={{ flex: 1, borderRadius: 7, backgroundColor: colors.pink, borderWidth: 3, borderColor: '#fff' }} />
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
      <Text style={{ fontFamily: fonts.bodyBold, fontSize: 12, color }}>{text}</Text>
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
  upNext: { position: 'absolute', left: 18, top: 16, backgroundColor: colors.overlay, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  playWrap: { position: 'absolute', right: 18, bottom: 18, width: 60, height: 60 },
  play: { width: 60, height: 60, borderRadius: 30, backgroundColor: colors.coralFill, alignItems: 'center', justifyContent: 'center' },
  pathChip: { height: 44, paddingHorizontal: 16, borderRadius: 999, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  spineBase: { position: 'absolute', left: 23, width: 3, borderRadius: 3, backgroundColor: colors.border },
  spine: { position: 'absolute', left: 23, width: 3, borderRadius: 3, overflow: 'hidden' },
  node: { width: NODE, height: NODE, borderRadius: NODE / 2, alignItems: 'center', justifyContent: 'center' },
  lessonCard: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, borderRadius: radius.lg },
  tile: { flex: 1, height: 170, borderRadius: 24, overflow: 'hidden' },
});
