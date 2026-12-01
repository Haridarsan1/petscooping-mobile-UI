import React, { useEffect, useRef, useState } from 'react';
import { EmptyState } from '../../src/components/EmptyState';
import { useScreenState } from '../../src/data/demoState';
import { ScreenSkeleton } from '../../src/components/ScreenSkeleton';
import { ScrollView, Share, StyleSheet, View } from 'react-native';
import { AnimatedPressable as Pressable } from '../../src/components/motion/AnimatedPressable';
import { withAccountKey } from '../../src/components/withAccountKey';
import { Text } from '../../src/components/ScaledText';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  ZoomIn,
  cancelAnimation,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import { BackButton } from '../../src/components/BackButton';
import { Button } from '../../src/components/Button';
import { CloseIcon, PlayIcon } from '../../src/components/Icons';
import { FlipCard } from '../../src/components/motion/FlipCard';
import { RingStamp, StampInner } from '../../src/components/RingStamp';
import { api } from '../../src/data/api';
import { RecapType, StampDef } from '../../src/data/careContent';
import { petImages } from '../../src/data/images';
import { useApi } from '../../src/data/useApi';
import { go, useTopPad } from '../../src/nav';
import { chunky, colors, fonts, radius, type } from '../../src/theme';
import { useLoop } from '../../src/theme/useLoop';
import { useReduceMotion } from '../../src/theme/useReduceMotion';
import { useTourTarget } from '../../src/components/demo/useTourTarget';

const BGS = [colors.onBright, colors.brandPink, colors.coralFill, colors.brandSage, colors.onBright]; // story slides keep their brand colour blocks in both themes
const DARK_BARS = [1, 3];
const N = 5;

export default withAccountKey(Passport);

function Passport() {
  const top = useTopPad();
  const reduce = useReduceMotion();
  const data = useApi(() => api.getPassport(), []);
  const [pick, setPick] = useState<string | null>(null);
  const [flip, setFlip] = useState(false);
  const tourRecap = useTourTarget('passport-recap');
  const [replay, setReplay] = useState<Record<string, number>>({});
  const shine = useLoop(3200, 0);
  const shineStyle = useAnimatedStyle(() => ({ transform: [{ translateX: -120 + 440 * shine.value }, { skewX: '-20deg' }] }));
  const float = useLoop(2400, 0);
  const floatStyle = useAnimatedStyle(() => ({ transform: [{ translateY: -8 * Math.sin(float.value * Math.PI) }] }));

  const mode = useScreenState();
  if (!data || mode === 'loading') return <ScreenSkeleton variant="passport" />;
  const { stamps, recap } = data;
  const earned = stamps.filter((s) => s.earned).length;
  const picked = stamps.find((s) => s.id === pick);

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={{ paddingTop: top, paddingHorizontal: 20, paddingBottom: 40, gap: 18 }} showsVerticalScrollIndicator={false}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <BackButton label="Back to Home" fallback="/" onPress={() => go('/')} />
          <Text accessibilityRole="header" style={type.h1}>{recap.petName}’s passport</Text>
        </View>

        <Animated.View entering={FadeInDown.springify().damping(10).stiffness(170)}>
          <Pressable accessibilityRole="button" accessibilityLabel={`Your monthly recap: ${recap.petName}’s ${recap.month}. Play`} onPress={() => go('/recap')} style={styles.recapBtn} {...(tourRecap as object)}>
            <Image source={petImages[recap.petName.toLowerCase() as 'bella']} style={StyleSheet.absoluteFill} contentFit="cover" accessibilityLabel="" />
            <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(35,35,38,.45)' }]} />
            {reduce ? null : <Animated.View style={[styles.shine, shineStyle]} />}
            <View style={styles.recapRow}>
              <View style={{ gap: 4, flex: 1, minWidth: 0, paddingRight: 8 }}>
                <Text style={{ fontFamily: fonts.heading, fontSize: 22, color: colors.onFill }}>{recap.petName}’s {recap.month}</Text>
              </View>
              <Animated.View style={[styles.playCircle, floatStyle]}>
                <PlayIcon size={20} />
              </Animated.View>
            </View>
          </Pressable>
        </Animated.View>

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.charcoal }}>Stamps · {earned} of {stamps.length}</Text>
        </View>
        {mode === 'empty' ? <EmptyState title="No stamps yet" body="Your first one is a lesson or a play ring away." action="Open Care" onAction={() => go('/care')} /> : null}
        <View style={[styles.grid, chunky, mode === 'empty' ? { display: 'none' } : null]}>
          {stamps.map((s, i) => (
            <StampCell
              key={s.id}
              stamp={s}
              index={i}
              replay={replay[s.id] ?? 0}
              onPress={() => {
                setPick(s.id);
                setFlip(false);
                setReplay((r) => ({ ...r, [s.id]: (r[s.id] ?? 0) + 1 }));
                if (s.earned) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
              }}
            />
          ))}
        </View>

        {picked ? (
          <Animated.View key={picked.id} entering={FadeInDown.springify().damping(10).stiffness(170)} accessibilityLiveRegion="polite">
            <Pressable accessibilityRole="button" accessibilityLabel={flip ? 'Show stamp' : 'See how it was earned'} accessibilityState={{ expanded: flip }} onPress={() => setFlip((f) => !f)}>
              <FlipCard
                flipped={flip}
                style={{ height: 156 }}
                front={
                  <View style={[styles.detail, { flex: 1 }]}>
                    <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, letterSpacing: 1, textTransform: 'uppercase', color: colors.pink }}>
                      {picked.earned ? `Earned ${picked.date}` : 'Not earned yet'}
                    </Text>
                    <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.onFill }}>{picked.title}</Text>
                  </View>
                }
                back={
                  <View style={[styles.detail, { flex: 1 }]}>
                    <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, letterSpacing: 1, textTransform: 'uppercase', color: colors.pink }}>How to earn it</Text>
                    <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 19.5, color: colors.textOnDark2 }}>{picked.how}</Text>
                  </View>
                }
              />
            </Pressable>
          </Animated.View>
        ) : null}

        <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 18, color: colors.text3 }}>Stamps never expire. Missing a day loses nothing.</Text>
      </ScrollView>

    </View>
  );
}

function StampCell({ stamp: s, index, replay, onPress }: { stamp: StampDef; index: number; replay: number; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={s.title + (s.earned ? `, earned ${s.date}` : ', not earned yet')}
      onPress={onPress}
      style={styles.cell}
    >
      <RingStamp size={82} color={s.color ?? colors.borderStrong} rot={s.rot ?? 0} earned={s.earned} replayKey={replay} delay={replay > 0 ? 0 : 150 + index * 120}>
        <StampInner size={62} color={s.color ?? colors.text3} earned={s.earned} title={s.title} sub={s.date} />
      </RingStamp>
      <Text style={{ fontFamily: fonts.bodyBold, fontSize: 13, lineHeight: 15, color: colors.text3, textAlign: 'center' }}>{s.hint}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.cream },
  recapBtn: { height: 172, borderRadius: 26, overflow: 'hidden' },
  shine: { position: 'absolute', top: 0, bottom: 0, width: 100, backgroundColor: 'rgba(255,255,255,.18)' },
  recapRow: { position: 'absolute', left: 18, right: 18, bottom: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  playCircle: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.coralFill, alignItems: 'center', justifyContent: 'center' },
  grid: { backgroundColor: colors.card, borderRadius: 26, paddingVertical: 18, paddingHorizontal: 14, flexDirection: 'row', flexWrap: 'wrap', rowGap: 14 },
  cell: { width: '33.33%', alignItems: 'center', gap: 6, paddingVertical: 4, minHeight: 44 },
  detail: { backgroundColor: colors.inverse, borderRadius: radius.xl, padding: 16, gap: 6 },
});
