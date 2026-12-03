import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import { Image } from 'expo-image';
import { Illustration, IllustrationName } from '../illustrations';
import { Sparkles } from './Sparkles';
import { Text } from '../ScaledText';
import { serviceImages } from '../../data/images';
import { GROOM_STEPS, GroomStep, YARD_ZONES, groomDone, vanPosition, zonesClean } from '../../data/visitScene';
import { colors, fonts } from '../../theme';
import { useReduceMotion } from '../../theme/useReduceMotion';

const W = 390;
const H = 300;
/** 2x2 yard zones, drawn as rounded lawns. Dirty zones show droppings; clean zones are bright with a check. */
const ZONES = [{ x: 24, y: 112, w: 164, h: 82 }, { x: 202, y: 112, w: 164, h: 82 }, { x: 24, y: 204, w: 164, h: 82 }, { x: 202, y: 204, w: 164, h: 82 }];
const DIRT: [number, number][][] = [[[50, 40], [110, 58], [140, 30]], [[40, 30], [90, 55], [130, 40]], [[60, 28], [100, 56], [145, 36]], [[36, 52], [88, 30], [128, 54]]];

function Zone({ i, clean }: { i: number; clean: boolean }) {
  const z = ZONES[i];
  return (
    <G>
      <Rect x={z.x} y={z.y} width={z.w} height={z.h} rx={20} fill={clean ? colors.leaf : colors.leafLip} opacity={clean ? 1 : 0.55} />
      <Rect x={z.x} y={z.y + z.h - 12} width={z.w} height={12} rx={6} fill={colors.leafLip} opacity={0.5} />
      {clean ? (
        <Path d={`M${z.x + z.w / 2 - 12} ${z.y + z.h / 2 - 2}l8 8 16-17`} stroke={colors.onFill} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      ) : (
        DIRT[i].map(([dx, dy], k) => <Circle key={k} cx={z.x + dx} cy={z.y + dy} r={7} fill="#8E5832" />)
      )}
    </G>
  );
}

/** Scooping visit: the yard in four zones that turn clean as the visit moves, and a van that drives to the gate. */
export function YardScene({ stage }: { stage: number }) {
  const reduce = useReduceMotion();
  const clean = zonesClean(stage);
  const van = useSharedValue(vanPosition(stage));
  useEffect(() => {
    van.value = reduce ? vanPosition(stage) : withTiming(vanPosition(stage), { duration: 1400 });
  }, [stage, reduce, van]);
  const vanStyle = useAnimatedStyle(() => ({ transform: [{ translateX: 8 + van.value * 250 }] }));
  return (
    <View style={{ height: H, backgroundColor: colors.mapBg, overflow: 'hidden' }} accessible accessibilityRole="image" accessibilityLabel={`Yard, ${clean} of ${YARD_ZONES} zones clean`}>
      <Svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" preserveAspectRatio="xMidYMid slice" style={StyleSheet.absoluteFill}>
        <Rect x={0} y={0} width={W} height={92} fill={colors.mapRoad} />
        <Path d="M0 60H390" stroke={colors.mapBlock} strokeWidth={4} strokeDasharray="16 14" />
        <Rect x={0} y={92} width={W} height={H - 92} fill={colors.mapGreen} />
        {Array.from({ length: YARD_ZONES }, (_, i) => <Zone key={i} i={i} clean={i < clean} />)}
      </Svg>
      <Animated.View style={[{ position: 'absolute', top: 26, left: 0 }, vanStyle]}><Illustration name="van" size={64} label="Care Pro van" /></Animated.View>
      <View style={{ position: 'absolute', right: 16, top: 24 }}><Illustration name="house" size={52} /></View>
      <Sparkles x={clean ? ZONES[Math.max(0, clean - 1)].x + ZONES[Math.max(0, clean - 1)].w / 2 : 0} y={clean ? ZONES[Math.max(0, clean - 1)].y + 30 : 0} burstKey={clean} />
    </View>
  );
}

const GROOM_ART: Record<GroomStep, IllustrationName> = { bath: 'water', brush: 'brush', nails: 'nailClipper', ears: 'ear' };
const GROOM_WORD: Record<GroomStep, string> = { bath: 'Bath', brush: 'Brush', nails: 'Nails', ears: 'Ears' };

/** Grooming visit: an icon row (bath, brush, nails, ears) that ticks off as the visit moves. */
export function GroomScene({ stage }: { stage: number }) {
  const done = groomDone(stage);
  return (
    <View style={{ height: H, backgroundColor: colors.skyTint, alignItems: 'center', justifyContent: 'center', gap: 22 }}>
      <Image source={serviceImages.groomDog} style={styles.groomPhoto} contentFit="cover" accessibilityLabel="" />
      <View style={{ flexDirection: 'row', gap: 12 }} accessible accessibilityLabel={`${done} of ${GROOM_STEPS.length} grooming steps done`}>
        {GROOM_STEPS.map((s, i) => {
          const on = i < done;
          return (
            <View key={s} style={{ alignItems: 'center', gap: 4 }}>
              <View style={[styles.gStep, on ? { backgroundColor: colors.leafTint, borderColor: colors.leaf } : null]}>
                <View style={{ opacity: on ? 1 : 0.5 }}><Illustration name={GROOM_ART[s]} size={38} /></View>
                {on ? <View style={styles.gCheck}><Svg width={12} height={12} viewBox="0 0 24 24"><Path d="M5 12.5l4.5 4.5L19 7.5" stroke={colors.onFill} strokeWidth={4.5} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg></View> : null}
              </View>
              <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 12, color: on ? colors.leafInk : colors.text3 }}>{GROOM_WORD[s]}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

/** Before and after photos with a divider you drag. A tap toggles it for people who cannot drag. */
export function BeforeAfter({ before, after, height = 190 }: { before: number; after: number; height?: number }) {
  const [w, setW] = useState(0);
  const x = useSharedValue(0.5);
  const start = useSharedValue(0.5);
  const [shown, setShown] = useState<'before' | 'after' | 'split'>('split');
  const pan = Gesture.Pan()
    .onBegin(() => { start.value = x.value; })
    .onUpdate((e) => { if (w > 0) x.value = Math.max(0.04, Math.min(0.96, start.value + e.translationX / w)); })
    .onEnd(() => { runOnJS(setShown)('split'); });
  const reveal = useAnimatedStyle(() => ({ width: `${x.value * 100}%` }));
  const bar = useAnimatedStyle(() => ({ left: `${x.value * 100}%` }));
  const cycle = () => {
    const next = shown === 'split' ? 'after' : shown === 'after' ? 'before' : 'split';
    setShown(next);
    x.value = withSpring(next === 'after' ? 0.96 : next === 'before' ? 0.04 : 0.5);
  };
  return (
    <GestureDetector gesture={pan}>
      <View
        style={{ height, borderRadius: 20, overflow: 'hidden' }}
        onLayout={(e) => setW(e.nativeEvent.layout.width)}
        accessible accessibilityRole="adjustable" accessibilityLabel="Before and after photo" accessibilityActions={[{ name: 'activate' }]} onAccessibilityAction={cycle}
      >
        <Image source={after} style={StyleSheet.absoluteFill} contentFit="cover" accessibilityLabel="" />
        <Animated.View style={[StyleSheet.absoluteFill, { right: undefined, overflow: 'hidden' }, reveal]}>
          <Image source={before} style={{ width: w, height }} contentFit="cover" accessibilityLabel="" />
        </Animated.View>
        <Animated.View style={[styles.bar, bar]} pointerEvents="none"><View style={styles.knob}><Text style={{ fontFamily: fonts.headingBold, fontSize: 13, color: colors.charcoal }}>↔</Text></View></Animated.View>
        <View style={[styles.tag, { left: 10 }]}><Text style={styles.tagTxt}>Before</Text></View>
        <View style={[styles.tag, { right: 10 }]}><Text style={styles.tagTxt}>After</Text></View>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  groomPhoto: { width: 120, height: 120, borderRadius: 60, borderWidth: 4, borderColor: colors.card },
  gStep: { width: 70, height: 70, borderRadius: 35, borderWidth: 3, borderColor: colors.border, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  gCheck: { position: 'absolute', right: -3, top: -3, width: 24, height: 24, borderRadius: 12, backgroundColor: colors.leaf, borderWidth: 2, borderColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  bar: { position: 'absolute', top: 0, bottom: 0, width: 4, marginLeft: -2, backgroundColor: colors.onFill, justifyContent: 'center', alignItems: 'center' },
  knob: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.onFill, alignItems: 'center', justifyContent: 'center' },
  tag: { position: 'absolute', top: 10, backgroundColor: 'rgba(35,35,38,.7)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  tagTxt: { fontFamily: fonts.bodyXBold, fontSize: 12, color: '#FFFFFF' },
});
