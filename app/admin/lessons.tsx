import React, { useState } from 'react';
import { StyleSheet, TextInput, View, useWindowDimensions } from 'react-native';
import { AnimatedPressable as Pressable } from '../../src/components/motion/AnimatedPressable';
import { Text } from '../../src/components/ScaledText';
import Animated, { FadeInDown, ZoomIn, useAnimatedProps } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';
import { Image } from 'expo-image';
import { AdminShell } from '../../src/components/AdminShell';
import { CheckIcon } from '../../src/components/Icons';
import { OVERLAY_NAMES, Overlay } from '../../src/data/adminContent';
import { api } from '../../src/data/api';
import { petImages } from '../../src/data/images';
import { useApi } from '../../src/data/useApi';
import { colors, fonts, radius, type, cardEdge } from '../../src/theme';
import { useLoop } from '../../src/theme/useLoop';
import { useReduceMotion } from '../../src/theme/useReduceMotion';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedPath = Animated.createAnimatedComponent(Path);
const OVERLAYS: Overlay[] = ['nose', 'path', 'pulse', 'beat', 'none'];
const PATH = 'M110 124 C108 96 114 72 132 58';
const bez = (t: number, a: number, b: number, c: number, d: number) => {
  'worklet';
  const u = 1 - t;
  return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d;
};

export default function AdminLessons() {
  const { width } = useWindowDimensions();
  const reduce = useReduceMotion();
  const studio = useApi(() => api.getLessonStudio(), []);
  const [sel, setSel] = useState(1);
  const [ov, setOv] = useState<Overlay[] | null>(null);
  const [trainer, setTrainer] = useState(false);
  const [published, setPublished] = useState(false);
  const stack = width < 1200;
  if (!studio) return <AdminShell active="lessons"><View /></AdminShell>;

  const overlays = ov ?? studio.initialOverlays;
  const cur = overlays[sel];
  const can = trainer && !published;
  const status: [string, string, string] = published ? ['Live in the app (demo)', colors.sageLight, colors.sageDark] : trainer ? ['Ready to publish', colors.goldTint, colors.goldDark] : ['In review', colors.pinkTint, colors.coralPressed];
  const listStatus = published ? 'Live' : 'In review';

  return (
    <AdminShell active="lessons">
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: 14 }}>
        <View style={{ gap: 4 }}>
          <Text style={{ fontFamily: fonts.bodyBold, fontSize: 14, color: colors.text3 }}>Lesson studio · {studio.path}</Text>
          <Text accessibilityRole="header" style={[type.h1, { fontSize: 28 }]}>{studio.lesson}</Text>
        </View>
        <View accessibilityLiveRegion="polite" style={{ borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: status[1] }}>
          <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: status[2] }}>{status[0]}</Text>
        </View>
      </View>

      <View style={{ flexDirection: stack ? 'column' : 'row', gap: 20, alignItems: 'flex-start' }}>
        <Animated.View entering={reduce ? undefined : FadeInDown.duration(500)} style={[styles.panel, { padding: 16, gap: 6, width: stack ? '100%' : 260 }]}>
          <Text accessibilityRole="header" style={[styles.h2, { marginBottom: 6 }]}>Path lessons</Text>
          {studio.list.slice(0, 2).map(([n, s]) => <ListRow key={n} name={n} status={s} />)}
          <ListRow name="3 · Teach “Sit”" status={listStatus} selected statusColor={published ? colors.sageDark : colors.coralPressed} />
          {studio.list.slice(2).map(([n, s]) => <ListRow key={n} name={n} status={s} />)}
        </Animated.View>

        <Animated.View entering={reduce ? undefined : FadeInDown.duration(500).delay(100)} style={[styles.panel, { padding: 20, gap: 14, flex: stack ? undefined : 1, width: stack ? '100%' : undefined }]}>
          <Text accessibilityRole="header" style={styles.h2}>Steps</Text>
          {studio.titles.map((t, i) => {
            const on = i === sel;
            return (
              <Pressable key={t} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => setSel(i)} style={[styles.step, { borderColor: on ? colors.charcoal : colors.border, backgroundColor: on ? colors.cream : colors.card }]}>
                <View style={[styles.num, { backgroundColor: on ? colors.coralFill : colors.surface }]}>
                  <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: on ? colors.onFill : colors.text2 }}>{i + 1}</Text>
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal }}>{t}</Text>
                  <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>Overlay: {OVERLAY_NAMES[overlays[i]]}</Text>
                </View>
              </Pressable>
            );
          })}
          <View style={{ borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 14, gap: 10 }}>
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.charcoal }}>Animation overlay for step {sel + 1}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {OVERLAYS.map((id) => {
                const on = id === cur;
                return (
                  <Pressable
                    key={id}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on }}
                    onPress={() => { const next = overlays.slice(); next[sel] = id; setOv(next); setPublished(false); }}
                    style={[styles.pill, { borderColor: on ? colors.charcoal : colors.borderStrong, backgroundColor: on ? colors.inverse : colors.card }]}
                  >
                    <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: on ? colors.onFill : colors.text2 }}>{OVERLAY_NAMES[id]}</Text>
                  </Pressable>
                );
              })}
            </View>
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.charcoal, paddingTop: 4 }}>Caption shown on video</Text>
            <TextInput accessibilityLabel="Caption shown on video" value={studio.captions[sel]} editable={false} style={styles.input} />
          </View>
        </Animated.View>

        <Animated.View entering={reduce ? undefined : FadeInDown.duration(500).delay(200)} style={{ alignItems: 'center', gap: 14, width: stack ? '100%' : 260 }}>
          <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.text3 }}>Live preview</Text>
          <View style={styles.phone}>
            <View style={styles.screen}>
              <View style={{ height: 230, overflow: 'hidden' }}>
                <Image source={petImages.bella} style={StyleSheet.absoluteFill} contentFit="cover" accessibilityLabel="Lesson video frame" />
                <OverlayPreview kind={cur} />
              </View>
              <View style={{ padding: 14, gap: 6 }}>
                <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, letterSpacing: 1, color: colors.coral }}>STEP {sel + 1} OF 4</Text>
                <Text style={{ fontFamily: fonts.heading, fontSize: 14, lineHeight: 18, color: colors.charcoal }}>{studio.titles[sel]}</Text>
                <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 17, color: colors.text2 }}>{studio.captions[sel]}</Text>
              </View>
            </View>
          </View>
        </Animated.View>
      </View>

      <Animated.View entering={reduce ? undefined : FadeInDown.duration(500).delay(300)} style={[styles.panel, { padding: 20, flexDirection: 'row', flexWrap: 'wrap', gap: 16, alignItems: 'center', justifyContent: 'space-between' }]}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
          <View style={[styles.review, { backgroundColor: trainer ? colors.sageLight : colors.pinkTint }]}>
            <View style={{ gap: 2, flex: 1 }}>
              <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal }}>Trainer reviewer sign-off</Text>
              <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>Positive-reinforcement method check</Text>
            </View>
            {!trainer ? (
              <Pressable accessibilityRole="button" accessibilityLabel="Approve as trainer reviewer" onPress={() => setTrainer(true)} style={styles.approve}>
                <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.onFill }}>Approve</Text>
              </Pressable>
            ) : (
              <Animated.View entering={ZoomIn.duration(400)} style={styles.okDot} accessibilityLabel="Approved"><CheckIcon size={16} color={colors.onFill} /></Animated.View>
            )}
          </View>
          <View style={[styles.review, { backgroundColor: colors.surface }]}>
            <View style={{ gap: 2, flex: 1 }}>
              <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal }}>Veterinary review</Text>
              <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>Not needed: no health guidance. Health lessons need an independent licensed veterinarian.</Text>
            </View>
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.text3 }}>Skipped</Text>
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: !can }}
          disabled={!can}
          onPress={() => setPublished(true)}
          style={[styles.publish, { backgroundColor: published ? colors.sage : can ? colors.coralFill : colors.border }]}
        >
          <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: published || can ? colors.onFill : colors.text3 }}>{published ? 'Published to the app (demo)' : 'Publish lesson'}</Text>
        </Pressable>
      </Animated.View>
    </AdminShell>
  );
}

function ListRow({ name, status, selected, statusColor }: { name: string; status: string; selected?: boolean; statusColor?: string }) {
  return (
    <View style={[styles.listRow, selected ? { backgroundColor: colors.surface } : null]}>
      <Text style={{ fontFamily: selected ? fonts.bodyXBold : fonts.bodyMedium, fontSize: 14, color: colors.charcoal }}>{name}</Text>
      <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: statusColor ?? (status === 'Live' ? colors.sageDark : colors.text3) }}>{status}</Text>
    </View>
  );
}

/** Small animated overlays drawn on the preview frame (static representative frame with reduce-motion). */
function OverlayPreview({ kind }: { kind: Overlay }) {
  const p = useLoop(1800, 0.5);
  const glow = useAnimatedProps(() => ({ r: 22 * (1 + 0.25 * Math.sin(p.value * Math.PI)) }));
  const dash = useAnimatedProps(() => ({ strokeDashoffset: 220 * (1 - p.value) }));
  const dot = useAnimatedProps(() => ({ cx: bez(p.value, 110, 108, 114, 132), cy: bez(p.value, 124, 96, 72, 58) }));
  const ripple = useAnimatedProps(() => ({ r: 10 + 42 * p.value, opacity: 1 - p.value }));
  const [lit, setLit] = useState(0);
  React.useEffect(() => {
    if (kind !== 'beat') return;
    const iv = setInterval(() => setLit((l) => (l + 1) % 3), 1000);
    return () => clearInterval(iv);
  }, [kind]);
  if (kind === 'none') return null;
  if (kind === 'beat') {
    return (
      <View style={{ position: 'absolute', left: 8, right: 8, bottom: 10, flexDirection: 'row', gap: 5 }}>
        {['Sits', '“Yes!”', 'Treat'].map((l, i) => (
          <View key={l} style={{ flex: 1, alignItems: 'center', borderRadius: 999, paddingVertical: 6, backgroundColor: i === lit ? colors.coralFill : colors.overlay }}>
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: i === lit ? colors.onFill : colors.charcoal }}>{l}</Text>
          </View>
        ))}
      </View>
    );
  }
  return (
    <Svg viewBox="0 0 220 230" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" style={StyleSheet.absoluteFill} accessibilityElementsHidden>
      {kind === 'nose' ? (
        <>
          <AnimatedCircle cx={110} cy={124} fill="none" stroke={colors.onFill} strokeWidth={2.5} strokeDasharray="5 6" animatedProps={glow} />
          <Circle cx={110} cy={124} r={6} fill={colors.coral} stroke={colors.onFill} strokeWidth={2.5} />
        </>
      ) : null}
      {kind === 'path' ? (
        <>
          <AnimatedPath d={PATH} fill="none" stroke={colors.onFill} strokeWidth={3.5} strokeLinecap="round" strokeDasharray="220" animatedProps={dash} />
          <AnimatedCircle r={6} fill={colors.coral} stroke={colors.onFill} strokeWidth={2.5} animatedProps={dot} />
        </>
      ) : null}
      {kind === 'pulse' ? <AnimatedCircle cx={110} cy={124} fill="none" stroke={colors.pink} strokeWidth={3} animatedProps={ripple} /> : null}
    </Svg>
  );
}

const styles = StyleSheet.create({
  panel: { backgroundColor: colors.card, borderRadius: radius.xl, ...cardEdge },
  h2: { fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal },
  listRow: { minHeight: 44, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 10, borderRadius: 12 },
  step: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 14, borderWidth: 1.5 },
  num: { width: 30, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  pill: { minHeight: 44, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1.5, justifyContent: 'center' },
  input: { height: 46, borderRadius: 12, borderWidth: 1.5, borderColor: colors.borderStrong, backgroundColor: colors.cream, paddingHorizontal: 14, fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.charcoal },
  phone: { width: 240, height: 430, borderRadius: 34, backgroundColor: colors.inverse, padding: 10 },
  screen: { flex: 1, borderRadius: 26, overflow: 'hidden', backgroundColor: colors.cream },
  review: { minWidth: 260, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16, borderRadius: 16, paddingVertical: 12, paddingHorizontal: 14 },
  approve: { minHeight: 44, paddingHorizontal: 14, borderRadius: 999, backgroundColor: colors.inverse, justifyContent: 'center' },
  okDot: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.sage, alignItems: 'center', justifyContent: 'center' },
  publish: { minHeight: 52, paddingHorizontal: 26, borderRadius: 999, justifyContent: 'center' },
});
