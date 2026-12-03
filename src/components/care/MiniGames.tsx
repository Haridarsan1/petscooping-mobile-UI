import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Easing, SharedValue, runOnJS, useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming,
} from 'react-native-reanimated';
import Svg, { Line, Path } from 'react-native-svg';
import Slider from '@react-native-community/slider';
import { Image } from 'expo-image';
import { AnimatedPressable as Pressable } from '../motion/AnimatedPressable';
import { BowlEmpty, Illustration, IllustrationName, WaterEmpty } from '../illustrations';
import { PawIcon } from '../Icons';
import { Text } from '../ScaledText';
import { Sparkles } from './Sparkles';
import type { GameProps } from './MiniFrame';
import { petImages } from '../../data/images';
import { colors, fonts } from '../../theme';
import { haptic, spring } from '../../theme/motion';

/* Every game is one screen, a few seconds long, and has a plain tap fallback for people who cannot drag or swipe. */

const BIG = 168;
/** Phones as short as 320x568 get smaller drawings so the title and the button both stay on screen. */
const useCompact = () => useWindowDimensions().height < 700;

/** Feed and water: tap the bowl, food or water drops in and the bar fills. */
export function DropGame({ art, dropColor, onDone, reduce, label }: Pick<GameProps, 'onDone' | 'reduce'> & { art: IllustrationName; dropColor: string; label: string }) {
  const fill = useSharedValue(0);
  const bounce = useSharedValue(1);
  const fall = useSharedValue(0);
  const [tapped, setTapped] = useState(false);
  const run = () => {
    if (tapped) return;
    setTapped(true);
    haptic.tap();
    if (reduce) { fill.value = 1; onDone(); return; }
    fall.value = withTiming(1, { duration: 650, easing: Easing.in(Easing.quad) });
    fill.value = withDelay(350, withTiming(1, { duration: 650 }));
    bounce.value = withDelay(500, withSequence(withSpring(1.12, spring.bouncy), withSpring(1, spring.bouncy)));
    setTimeout(() => onDone(), 1150);
  };
  const bowl = useAnimatedStyle(() => ({ transform: [{ scale: bounce.value }] }));
  const bar = useAnimatedStyle(() => ({ width: `${fill.value * 100}%` }));
  const shown = useAnimatedStyle(() => ({ opacity: fill.value }));
  return (
    <View style={{ alignItems: 'center', gap: 28 }}>
      <View style={{ width: BIG + 40, height: BIG + 60, alignItems: 'center', justifyContent: 'flex-end' }}>
        {[0, 1, 2, 3, 4].map((i) => <Drop key={i} i={i} color={dropColor} fall={fall} />)}
        <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={run} style={{ width: BIG, height: BIG }}>
          <Animated.View style={bowl}>
            {art === 'bowl' ? <BowlEmpty size={BIG} /> : <WaterEmpty size={BIG} />}
            <Animated.View style={[StyleSheet.absoluteFill, shown]}><Illustration name={art} size={BIG} /></Animated.View>
          </Animated.View>
        </Pressable>
      </View>
      <View style={styles.bar}><Animated.View style={[styles.barFill, { backgroundColor: dropColor }, bar]} /></View>
    </View>
  );
}
function Drop({ i, color, fall }: { i: number; color: string; fall: SharedValue<number> }) {
  const x = (i - 2) * 22;
  const style = useAnimatedStyle(() => ({
    opacity: fall.value === 0 ? 0 : fall.value > 0.95 ? 0 : 1,
    transform: [{ translateX: x }, { translateY: -70 + fall.value * (92 + (i % 2) * 8) - (i % 3) * 12 * (1 - fall.value) }],
  }));
  return <Animated.View pointerEvents="none" style={[styles.drop, { backgroundColor: color }, style]} />;
}

/** Walk: start, a paw trail grows while the timer runs, stop. One real second counts as one demo minute. */
export function WalkGame({ onDone }: Pick<GameProps, 'onDone' | 'reduce'>) {
  const [running, setRunning] = useState(false);
  const [secs, setSecs] = useState(0);
  const ref = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => () => { if (ref.current) clearInterval(ref.current); }, []);
  const start = () => {
    haptic.tap();
    setRunning(true);
    ref.current = setInterval(() => setSecs((s) => s + 1), 1000);
  };
  const stop = () => {
    if (ref.current) clearInterval(ref.current);
    onDone(Math.max(1, secs));
  };
  const marks = Math.min(secs, 8);
  return (
    <View style={{ alignItems: 'center', gap: 18 }}>
      <View style={styles.trail}>
        {Array.from({ length: marks }, (_, i) => (
          <Animated.View key={i} style={{ position: 'absolute', left: 20 + i * 32, top: i % 2 ? 24 : 70, transform: [{ rotate: i % 2 ? '-18deg' : '18deg' }] }}>
            <PawIcon size={30} color={i === marks - 1 ? colors.coralFill : colors.coral} />
          </Animated.View>
        ))}
        <View style={{ position: 'absolute', left: 8, bottom: 0 }}><Illustration name="house" size={52} /></View>
      </View>
      <Text accessibilityLiveRegion="polite" style={styles.bigNum}>{secs} <Text style={styles.unit}>min</Text></Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={running ? 'Stop the walk' : 'Start the walk'}
        onPress={running ? stop : start}
        style={[styles.round, { backgroundColor: running ? colors.coralFill : colors.leaf, borderBottomColor: running ? colors.coralLip : colors.leafLip }]}
      >
        {running ? <View style={styles.stopSq} /> : <Svg width={36} height={36} viewBox="0 0 24 24"><Path d="M8 5v14l11-7z" fill={colors.onFill} /></Svg>}
      </Pressable>
    </View>
  );
}

/** Meds: drag the pill onto the check. A tap on the check does the same, for people who cannot drag. */
const TRAVEL = 190;
export function PillGame({ medName, onDone, reduce }: Pick<GameProps, 'onDone' | 'reduce'> & { medName: string }) {
  const y = useSharedValue(0);
  const x = useSharedValue(0);
  const ok = useSharedValue(0);
  const [done, setDone] = useState(false);
  const finish = () => { if (done) return; setDone(true); haptic.success(); onDone(); };
  const snap = () => {
    ok.value = withSpring(1, spring.bouncy);
    runOnJS(finish)();
  };
  const pan = Gesture.Pan()
    .onUpdate((e) => { x.value = e.translationX; y.value = e.translationY; })
    .onEnd((e) => {
      const dx = e.translationX;
      const dy = e.translationY + TRAVEL;
      if (Math.sqrt(dx * dx + dy * dy) < 70) { x.value = withSpring(0); y.value = withSpring(-TRAVEL); runOnJS(snap)(); }
      else { x.value = withSpring(0); y.value = withSpring(0); }
    });
  const pill = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }, { translateY: y.value }, { scale: 1 - ok.value * 0.4 }], opacity: 1 - ok.value * 0.5 }));
  const leafCheck = useAnimatedStyle(() => ({ opacity: 1 - ok.value }));
  const whiteCheck = useAnimatedStyle(() => ({ opacity: ok.value }));
  const target = useAnimatedStyle(() => ({ transform: [{ scale: 1 + ok.value * 0.15 }], backgroundColor: ok.value > 0.5 ? colors.leaf : colors.card }));
  return (
    <View style={{ alignItems: 'center', gap: 10, height: TRAVEL + 150, justifyContent: 'space-between' }}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Give ${medName}`} onPress={() => { if (!done) { ok.value = withSpring(1); finish(); } }}>
        <Animated.View style={[styles.target, target]}>
          <Animated.View style={leafCheck}><Svg width={44} height={44} viewBox="0 0 24 24"><Path d="M5 12.5l4.5 4.5L19 7.5" stroke={colors.leaf} strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg></Animated.View>
          <Animated.View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }, whiteCheck]}><Svg width={44} height={44} viewBox="0 0 24 24"><Path d="M5 12.5l4.5 4.5L19 7.5" stroke={colors.onFill} strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg></Animated.View>
        </Animated.View>
      </Pressable>
      <Text style={styles.medName}>{medName}</Text>
      <GestureDetector gesture={pan}>
        <Animated.View style={pill} accessible={false}><Illustration name="pill" size={110} /></Animated.View>
      </GestureDetector>
    </View>
  );
}

/** Brush: swipe across the coat photo; stars pop where the brush goes. */
const COAT_FULL = 250;
const COAT_SMALL = 170;
const NEEDED = 520;
export function BrushGame({ pet, onDone }: Pick<GameProps, 'pet' | 'onDone'>) {
  const COAT = useCompact() ? COAT_SMALL : COAT_FULL;
  const [len, setLen] = useState(0);
  const [at, setAt] = useState({ x: COAT / 2, y: COAT / 2 });
  const add = (x: number, y: number, step: number) => { setLen((l) => Math.min(NEEDED, l + step)); setAt({ x, y }); };
  // a burst of stars every 70 px of brushing, and one success when the coat is done
  const strokes = Math.floor(len / 70);
  useEffect(() => { if (strokes > 0) haptic.select(); }, [strokes]);
  const finished = len >= NEEDED;
  useEffect(() => { if (finished) { haptic.success(); onDone(); } }, [finished, onDone]);
  const tapBrush = () => add(COAT / 2, COAT / 2, 140);
  const pan = Gesture.Pan()
    .minDistance(2)
    .onUpdate((e) => { runOnJS(add)(e.x, e.y, Math.abs(e.velocityX / 60) + Math.abs(e.velocityY / 60)); });
  return (
    <View style={{ alignItems: 'center', gap: 18 }}>
      <GestureDetector gesture={pan}>
        <View style={[styles.coat, { width: COAT, height: COAT }]} accessible accessibilityRole="adjustable" accessibilityLabel={`Brush ${pet.name}`} accessibilityActions={[{ name: 'activate' }]} onAccessibilityAction={tapBrush}>
          <Image source={petImages[pet.image]} style={StyleSheet.absoluteFill} contentFit="cover" accessibilityLabel="" />
          <Sparkles x={at.x} y={at.y} burstKey={strokes} />
        </View>
      </GestureDetector>
      <View style={styles.bar}><View style={[styles.barFill, { backgroundColor: colors.sky, width: `${(len / NEEDED) * 100}%` }]} /></View>
      <Pressable accessibilityRole="button" accessibilityLabel={`Brush ${pet.name} with one tap`} onPress={tapBrush} style={styles.brushBtn}>
        <Illustration name="brush" size={44} />
      </Pressable>
    </View>
  );
}

/** Play: every tap on the ball is a 5-minute block, three blocks make 15. */
export function PlayGame({ onBlock, onDone, reduce }: Pick<GameProps, 'onDone' | 'reduce'> & { onBlock: (minutes: number) => void }) {
  const [blocks, setBlocks] = useState(0);
  const hop = useSharedValue(0);
  const tap = () => {
    if (blocks >= 3) return;
    haptic.tap();
    const n = blocks + 1;
    setBlocks(n);
    onBlock(5);
    if (!reduce) hop.value = withSequence(withTiming(-46, { duration: 150 }), withSpring(0, spring.bouncy));
    if (n >= 3) setTimeout(() => onDone(15), 450);
  };
  const ball = useAnimatedStyle(() => ({ transform: [{ translateY: hop.value }] }));
  return (
    <View style={{ alignItems: 'center', gap: 26 }}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Add 5 minutes of play, ${blocks} of 3`} onPress={tap} style={{ width: BIG, height: BIG + 50, justifyContent: 'flex-end' }}>
        <Animated.View style={ball}><Illustration name="ball" size={BIG} /></Animated.View>
      </Pressable>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        {[0, 1, 2].map((i) => (
          <View key={i} style={[styles.block, i < blocks ? { backgroundColor: colors.sunny, borderColor: colors.sunnyLip } : null]}>
            <Text style={{ fontFamily: fonts.headingBold, fontSize: 16, color: i < blocks ? colors.onBright : colors.text3 }}>5</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

/** Weight: the scale needle springs to the number. Slider and buttons both set it. */
export function WeightGame({ start, onDone, reduce }: Pick<GameProps, 'onDone' | 'reduce'> & { start: number }) {
  const max = Math.max(40, Math.ceil((start * 2) / 10) * 10);
  const [v, setV] = useState(start);
  const angle = useSharedValue(((start / max) * 180) - 90);
  useEffect(() => {
    const a = (Math.min(v, max) / max) * 180 - 90;
    angle.value = reduce ? a : withSpring(a, { damping: 7, stiffness: 120 });
  }, [v, max, reduce, angle]);
  const needle = useAnimatedStyle(() => ({ transform: [{ rotate: `${angle.value}deg` }] }));
  const set = (n: number) => setV(Math.max(2, Math.min(max, Math.round(n))));
  const small = useCompact();
  return (
    <View style={{ alignItems: 'center', gap: small ? 4 : 14, width: '100%' }}>
      <View style={[styles.dial, small ? { transform: [{ scale: 0.75 }], marginVertical: -16 } : null]}>
        <Svg width={240} height={130} viewBox="0 0 240 130">
          <Path d="M20 120a100 100 0 0 1 200 0" stroke={colors.border} strokeWidth={16} strokeLinecap="round" fill="none" />
          <Path d="M20 120a100 100 0 0 1 200 0" stroke={colors.leaf} strokeWidth={16} strokeLinecap="round" fill="none" strokeDasharray={`${(Math.min(v, max) / max) * 314} 400`} />
          {[0, 0.25, 0.5, 0.75, 1].map((t) => {
            const a = Math.PI * (1 - t);
            return <Line key={t} x1={120 + Math.cos(a) * 82} y1={120 - Math.sin(a) * 82} x2={120 + Math.cos(a) * 92} y2={120 - Math.sin(a) * 92} stroke={colors.text3} strokeWidth={3} strokeLinecap="round" />;
          })}
        </Svg>
        <Animated.View style={[styles.needle, needle]}>
          <View style={{ width: 6, height: 86, borderRadius: 3, backgroundColor: colors.coralFill }} />
        </Animated.View>
        <View style={styles.hub}><Hub /></View>
      </View>
      <Text accessibilityLiveRegion="polite" style={[styles.bigNum, small ? { fontSize: 42 } : null]}>{v} <Text style={styles.unit}>lbs</Text></Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, width: '100%' }}>
        <Pressable accessibilityRole="button" accessibilityLabel="One pound less" onPress={() => set(v - 1)} style={styles.step}><Text style={styles.stepTxt}>−</Text></Pressable>
        <Slider accessibilityLabel="Weight in pounds" style={{ flex: 1, height: 44 }} minimumValue={2} maximumValue={max} step={1} value={v} onValueChange={(n) => set(n)} minimumTrackTintColor={colors.leaf} maximumTrackTintColor={colors.border} thumbTintColor={colors.leaf} />
        <Pressable accessibilityRole="button" accessibilityLabel="One pound more" onPress={() => set(v + 1)} style={styles.step}><Text style={styles.stepTxt}>+</Text></Pressable>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={`Save ${v} pounds`} onPress={() => onDone(v)} style={[styles.round, small ? { width: 68, height: 68, borderRadius: 34 } : null, { backgroundColor: colors.leaf, borderBottomColor: colors.leafLip }]}>
        <Svg width={38} height={38} viewBox="0 0 24 24"><Path d="M5 12.5l4.5 4.5L19 7.5" stroke={colors.onFill} strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>
      </Pressable>
    </View>
  );
}

/** A plain disc for the dial hub. */
function Hub() {
  return <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: colors.coralLip }} />;
}

const styles = StyleSheet.create({
  bar: { width: 220, height: 18, borderRadius: 9, backgroundColor: colors.card, overflow: 'hidden', borderWidth: 2, borderColor: colors.borderStrong },
  barFill: { height: '100%', borderRadius: 9 },
  drop: { position: 'absolute', top: 0, width: 16, height: 16, borderRadius: 8 },
  trail: { width: 300, height: 130, overflow: 'hidden' },
  bigNum: { fontFamily: fonts.heading, fontSize: 56, color: colors.charcoal },
  unit: { fontFamily: fonts.bodyXBold, fontSize: 22, color: colors.text3 },
  round: { width: 88, height: 88, borderRadius: 44, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 6 },
  stopSq: { width: 30, height: 30, borderRadius: 7, backgroundColor: colors.onFill },
  target: { width: 96, height: 96, borderRadius: 48, borderWidth: 4, borderStyle: 'dashed', borderColor: colors.leaf, alignItems: 'center', justifyContent: 'center' },
  medName: { fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.text2 },
  coat: { borderRadius: 40, overflow: 'hidden', backgroundColor: colors.card },
  brushBtn: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.card, borderWidth: 2, borderColor: colors.borderStrong, alignItems: 'center', justifyContent: 'center' },
  block: { width: 56, height: 56, borderRadius: 28, borderWidth: 3, borderColor: colors.borderStrong, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  dial: { width: 240, height: 130, alignItems: 'center' },
  needle: { position: 'absolute', left: 117, top: 34, width: 6, height: 172, alignItems: 'center' },
  hub: { position: 'absolute', left: 109, top: 109 },
  step: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.card, borderWidth: 2, borderColor: colors.borderStrong, alignItems: 'center', justifyContent: 'center' },
  stepTxt: { fontFamily: fonts.headingBold, fontSize: 24, color: colors.charcoal },
});
