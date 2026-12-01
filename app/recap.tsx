import React, { useEffect, useState } from 'react';
import { Share, StyleSheet, View } from 'react-native';
import { AnimatedPressable as Pressable } from '../src/components/motion/AnimatedPressable';
import { Text } from '../src/components/ScaledText';
import Animated, { Easing, FadeIn, FadeInDown, ZoomIn, cancelAnimation, runOnJS, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { Image } from 'expo-image';
import { Button } from '../src/components/Button';
import { CloseIcon } from '../src/components/Icons';
import { RingStamp } from '../src/components/RingStamp';
import { api } from '../src/data/api';
import { RecapType } from '../src/data/careContent';
import { petImages } from '../src/data/images';
import { useApi } from '../src/data/useApi';
import { back } from '../src/nav';
import { colors, fonts } from '../src/theme';
import { useReduceMotion } from '../src/theme/useReduceMotion';

const BGS = [colors.onBright, colors.brandPink, colors.coralFill, colors.brandSage, colors.onBright]; // story slides keep their brand colour blocks in both themes
const DARK_BARS = [1, 3];
const N = 5;

/** Full-screen monthly recap story (5 slides). Auto-advances; tap anywhere to go next. */
export default function RecapRoute() {
  const reduce = useReduceMotion();
  const data = useApi(() => api.getPassport(), []);
  const [slide, setSlide] = useState(0);
  if (!data) return <View style={{ flex: 1, backgroundColor: colors.inverse }} />;
  return <Recap recap={data.recap} slide={slide} setSlide={(n) => (n < 0 ? back('/passport') : setSlide(n))} top={0} reduce={reduce} />;
}

type RecapData = RecapType;

function Recap({ recap, slide, setSlide, top, reduce }: { recap: RecapData; slide: number; setSlide: (n: number) => void; top: number; reduce: boolean }) {
  const next = () => setSlide(slide + 1 < N ? slide + 1 : -1);
  const close = () => setSlide(-1);
  const dark = DARK_BARS.includes(slide);
  const bar = dark ? colors.onBright : colors.onFill;
  const fg = dark ? colors.onBright : colors.onFill;
  const shared = async () => {
    try {
      await Share.share({ message: `${recap.petName} · ${recap.month}: ${recap.visits} visits · ${recap.minutes} min practice · 3 stamps. PawKeep` });
    } catch {
      /* sharing is unavailable on some browsers; nothing to do */
    }
  };

  return (
    <Animated.View entering={FadeIn.duration(300)} style={[styles.recap, { backgroundColor: BGS[slide] }]} accessibilityViewIsModal accessibilityLabel={`${recap.petName}’s ${recap.month} recap`}>
      <View style={[styles.bars, { top: 50 }]}>
        {Array.from({ length: N }, (_, i) => (
          <RecapBar key={`${i}-${i === slide ? slide : ''}`} state={i < slide ? 'done' : i === slide ? 'active' : 'todo'} ms={i === N - 1 ? 6000 : 4000} color={bar} reduce={reduce} onDone={() => i < N - 1 && setSlide(i + 1)} />
        ))}
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Close recap" onPress={close} style={styles.close}>
        <CloseIcon size={22} color={fg} />
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Next" onPress={next} style={styles.nextZone} />

      {slide === 0 && (
        <View style={[styles.slide, { top: 150, gap: 18 }]} pointerEvents="none">
          <Animated.View entering={ZoomIn.duration(800)}>
            <Image source={petImages[recap.petName.toLowerCase() as 'bella']} style={{ width: 150, height: 150, borderRadius: 75, borderWidth: 6, borderColor: 'rgba(255,255,255,.25)' }} accessibilityLabel="" />
          </Animated.View>
          <Animated.Text entering={FadeInDown.springify().damping(10).stiffness(170).delay(400)} style={{ fontFamily: fonts.heading, fontSize: 34, lineHeight: 37, color: fg }}>{recap.petName}’s {recap.month}</Animated.Text>
          <Animated.Text entering={FadeInDown.springify().damping(10).stiffness(170).delay(700)} style={{ fontFamily: fonts.bodyMedium, fontSize: 17, lineHeight: 26, color: fg, opacity: 0.9 }}>What a month for a 9-month-old. Let’s look back.</Animated.Text>
        </View>
      )}
      {slide === 1 && (
        <View style={[styles.slide, { top: 190, gap: 10 }]} pointerEvents="none">
          <Animated.Text entering={FadeInDown.springify().damping(10).stiffness(170)} style={[styles.lead, { color: fg }]}>Your care team visited</Animated.Text>
          <Animated.Text entering={ZoomIn.duration(800).delay(200)} style={[styles.big, { color: fg, fontSize: 120, lineHeight: 120 }]}>{recap.visits}</Animated.Text>
          <Animated.Text entering={FadeInDown.springify().damping(10).stiffness(170).delay(500)} style={[styles.lead, { color: fg }]}>times</Animated.Text>
          <Animated.Text entering={FadeInDown.springify().damping(10).stiffness(170).delay(800)} style={[styles.small, { color: fg }]}>{recap.visitBreakdown}</Animated.Text>
        </View>
      )}
      {slide === 2 && (
        <View style={[styles.slide, { top: 190, gap: 10 }]} pointerEvents="none">
          <Animated.Text entering={FadeInDown.springify().damping(10).stiffness(170)} style={[styles.lead, { color: fg }]}>You practised together for</Animated.Text>
          <Animated.Text entering={ZoomIn.duration(800).delay(200)} style={[styles.big, { color: fg, fontSize: 110, lineHeight: 110 }]}>{recap.minutes}</Animated.Text>
          <Animated.Text entering={FadeInDown.springify().damping(10).stiffness(170).delay(500)} style={[styles.lead, { color: fg }]}>minutes</Animated.Text>
          <Animated.Text entering={FadeInDown.springify().damping(10).stiffness(170).delay(800)} style={[styles.small, { color: fg, opacity: 0.9 }]}>Across {recap.lessons} lessons. Top skill: {recap.topSkill}.</Animated.Text>
        </View>
      )}
      {slide === 3 && (
        <View style={[styles.slide, { top: 180, gap: 18 }]} pointerEvents="none">
          <Animated.Text entering={FadeInDown.springify().damping(10).stiffness(170)} style={[styles.lead, { color: fg }]}>{recap.newStamps.length} new passport stamps</Animated.Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {recap.newStamps.map((st, i) => (
              <RingStamp key={st.color} size={92} color={st.color} rot={st.rot} delay={300 + i * 500} filled="transparent">
                <Text style={{ fontFamily: fonts.heading, fontSize: 13, textAlign: 'center', color: st.color }}>{st.label[0]}{'\n'}{st.label[1]}</Text>
              </RingStamp>
            ))}
          </View>
          <Animated.Text entering={FadeInDown.springify().damping(10).stiffness(170).delay(1800)} style={[styles.small, { color: fg }]}>{recap.next}</Animated.Text>
        </View>
      )}
      {slide === 4 && (
        <View style={[styles.slide, { top: 150, alignItems: 'center', gap: 18 }]} pointerEvents="box-none">
          <Animated.View entering={ZoomIn.duration(800)} style={styles.shareCard}>
            <Image source={petImages[recap.petName.toLowerCase() as 'bella']} style={{ width: '100%', height: 150, borderRadius: 18 }} contentFit="cover" accessibilityLabel="" />
            <Text style={{ fontFamily: fonts.heading, fontSize: 16, color: colors.charcoal }}>{recap.petName} · {recap.month}</Text>
            <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.text2 }}>{recap.visits} visits · {recap.minutes} min practice · 3 stamps</Text>
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.coral }}>PawKeep</Text>
          </Animated.View>
          <Animated.View entering={FadeInDown.springify().damping(10).stiffness(170).delay(600)} style={{ zIndex: 2 }}>
            <Button label={`Share ${recap.petName}’s card`} variant="light" height={54} fontSize={16} style={{ backgroundColor: colors.card, borderWidth: 0, paddingHorizontal: 28 }} onPress={shared} />
          </Animated.View>
        </View>
      )}
    </Animated.View>
  );
}

function RecapBar({ state, ms, color, reduce, onDone }: { state: 'done' | 'active' | 'todo'; ms: number; color: string; reduce: boolean; onDone: () => void }) {
  const p = useSharedValue(state === 'done' ? 1 : 0);
  useEffect(() => {
    cancelAnimation(p);
    if (state === 'done') p.value = 1;
    else if (state === 'active') {
      if (reduce) p.value = 1;
      else {
        p.value = 0;
        p.value = withTiming(1, { duration: ms, easing: Easing.linear }, (f) => {
          if (f) runOnJS(onDone)();
        });
      }
    } else p.value = 0;
  }, [state, ms, reduce]); // eslint-disable-line react-hooks/exhaustive-deps
  const fill = useAnimatedStyle(() => ({ width: `${p.value * 100}%` }));
  return (
    <View style={styles.barTrack}>
      <Animated.View style={[{ height: 3, backgroundColor: color }, fill]} />
    </View>
  );
}


const styles = StyleSheet.create({
  recap: { flex: 1 },
  bars: { position: 'absolute', left: 12, right: 12, flexDirection: 'row', gap: 4 },
  barTrack: { flex: 1, height: 3, borderRadius: 3, backgroundColor: 'rgba(255,255,255,.35)', overflow: 'hidden' },
  close: { position: 'absolute', right: 12, top: 62, width: 44, height: 44, alignItems: 'center', justifyContent: 'center', zIndex: 3 },
  nextZone: { position: 'absolute', left: 0, right: 0, top: 110, bottom: 0 },
  slide: { position: 'absolute', left: 28, right: 28 },
  lead: { fontFamily: fonts.bodyXBold, fontSize: 18 },
  big: { fontFamily: fonts.headingBold },
  small: { fontFamily: fonts.bodyMedium, fontSize: 16, lineHeight: 23 },
  shareCard: { width: 250, backgroundColor: colors.cream, borderRadius: 26, padding: 14, gap: 10, transform: [{ rotate: '-3deg' }] },
});
