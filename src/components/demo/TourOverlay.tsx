import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { AnimatedPressable as Pressable } from '../motion/AnimatedPressable';
import { Text } from '../ScaledText';
import Animated, { FadeIn } from 'react-native-reanimated';
import { demoMode } from '../../data/demoMode';
import { endTour, goToTourStep } from '../../data/demoActions';
import { TOUR_STEPS } from '../../data/tourSteps';
import { colors, fonts, radius, shadows } from '../../theme';
import { useReduceMotion } from '../../theme/useReduceMotion';
import { ViewHandle, getTourTarget } from './useTourTarget';

type Rect = { x: number; y: number; w: number; h: number };
const PAD = 6;
const DIM = 'rgba(35,35,38,.62)';

/**
 * Guided tour: dims the phone, leaves a hole around the target (touches pass through it) and shows a
 * short card with Back / Next / Skip. It sits inside the phone frame and measures relative to itself,
 * so it also works when the frame is scaled down on short screens.
 */
export function TourOverlay() {
  const { tourActive, tourStep } = demoMode.use();
  if (!tourActive) return null;
  return <Overlay key={tourStep} step={tourStep} />;
}

function Overlay({ step: index }: { step: number }) {
  const reduce = useReduceMotion();
  const step = TOUR_STEPS[index];
  const last = index === TOUR_STEPS.length - 1;
  const rootRef = useRef<ViewHandle>(null);
  const [size, setSize] = useState({ w: 390, h: 844 });
  const [rect, setRect] = useState<Rect | null>(null);
  const [cardH, setCardH] = useState(190);

  const measure = useCallback(() => {
    const target = step.target ? getTourTarget(step.target) : null;
    const root = rootRef.current;
    if (!target || !root) return setRect((r) => (r === null ? r : null));
    root.measureInWindow((ox, oy, ow) => {
      target.measureInWindow((tx, ty, tw, th) => {
        const scale = ow > 0 ? ow / size.w : 1;
        if (!tw || !th) return setRect(null);
        const next = { x: (tx - ox) / scale, y: (ty - oy) / scale, w: tw / scale, h: th / scale };
        setRect((r) => (r && Math.abs(r.x - next.x) < 1 && Math.abs(r.y - next.y) < 1 && Math.abs(r.w - next.w) < 1 && Math.abs(r.h - next.h) < 1 ? r : next));
      });
    });
  }, [step.target, size.w]);

  useEffect(() => {
    measure();
    const iv = setInterval(measure, 350);
    return () => clearInterval(iv);
  }, [measure]);

  // Highlight box, clamped inside the phone.
  const hl = rect
    ? (() => {
        const x = Math.max(0, rect.x - PAD);
        const y = Math.max(0, rect.y - PAD);
        const r = Math.min(size.w, rect.x + rect.w + PAD);
        const b = Math.min(size.h, rect.y + rect.h + PAD);
        return { x, y, w: Math.max(0, r - x), h: Math.max(0, b - y) };
      })()
    : null;

  const below = hl ? hl.y + hl.h + 12 + cardH <= size.h - 8 : false;
  const cardTop = hl
    ? below
      ? hl.y + hl.h + 12
      : Math.max(8, Math.min(size.h - cardH - 8, hl.y - cardH - 12))
    : Math.max(8, (size.h - cardH) / 2);

  const next = () => (last ? endTour() : goToTourStep(index + 1));
  const back = () => goToTourStep(index - 1);

  const Wrapper = reduce ? View : Animated.View;
  const fade = reduce ? {} : { entering: FadeIn.duration(220) };

  return (
    <View
      ref={rootRef}
      pointerEvents="box-none"
      style={styles.root}
      onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
    >
      {hl ? (
        <>
          <View style={[styles.dim, { left: 0, top: 0, right: 0, height: hl.y }]} />
          <View style={[styles.dim, { left: 0, top: hl.y + hl.h, right: 0, bottom: 0 }]} />
          <View style={[styles.dim, { left: 0, top: hl.y, width: hl.x, height: hl.h }]} />
          <View style={[styles.dim, { left: hl.x + hl.w, top: hl.y, right: 0, height: hl.h }]} />
          <View pointerEvents="none" style={[styles.ring, { left: hl.x, top: hl.y, width: hl.w, height: hl.h }]} />
        </>
      ) : (
        <View style={[styles.dim, StyleSheet.absoluteFill]} />
      )}

      <Wrapper
        {...(fade as object)}
        key={index}
        onLayout={(e: { nativeEvent: { layout: { height: number } } }) => setCardH(e.nativeEvent.layout.height)}
        accessibilityViewIsModal
        accessibilityLiveRegion="polite"
        {...(Platform.OS === 'web' ? ({ role: 'dialog', 'aria-label': `Tour step ${index + 1} of ${TOUR_STEPS.length}: ${step.title}` } as object) : null)}
        style={[styles.card, shadows.bar, { top: cardTop }]}
      >
        <Text style={styles.count}>Step {index + 1} of {TOUR_STEPS.length}</Text>
        <Text accessibilityRole="header" style={styles.title}>{step.title}</Text>
        <Text style={styles.body}>{step.body}</Text>
        <View style={styles.row}>
          <Pressable accessibilityRole="button" accessibilityLabel="Skip the tour" onPress={endTour} style={[styles.btn, styles.ghost]}>
            <Text style={[styles.btnTxt, { color: colors.text2 }]}>Skip</Text>
          </Pressable>
          <View style={{ flex: 1 }} />
          {index > 0 ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Previous stop" onPress={back} style={[styles.btn, styles.outline]}>
              <Text style={[styles.btnTxt, { color: colors.charcoal }]}>Back</Text>
            </Pressable>
          ) : null}
          <Pressable accessibilityRole="button" accessibilityLabel={last ? 'Finish the tour' : 'Next stop'} onPress={next} style={[styles.btn, styles.primary]}>
            <Text style={[styles.btnTxt, { color: '#fff' }]}>{last ? 'Finish' : 'Next'}</Text>
          </Pressable>
        </View>
      </Wrapper>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { ...StyleSheet.absoluteFill, zIndex: 1000 },
  dim: { position: 'absolute', backgroundColor: DIM },
  ring: { position: 'absolute', borderRadius: 18, borderWidth: 2.5, borderColor: '#fff' },
  card: { position: 'absolute', left: 14, right: 14, backgroundColor: colors.card, borderRadius: radius.xl, padding: 16, gap: 6 },
  count: { fontFamily: fonts.bodyXBold, fontSize: 11.5, letterSpacing: 1, textTransform: 'uppercase', color: colors.coral },
  title: { fontFamily: fonts.heading, fontSize: 17, lineHeight: 23, color: colors.charcoal },
  body: { fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 20, color: colors.text2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 },
  btn: { minHeight: 44, minWidth: 44, paddingHorizontal: 16, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  btnTxt: { fontFamily: fonts.bodyXBold, fontSize: 14 },
  ghost: { paddingHorizontal: 8 },
  outline: { borderWidth: 1.5, borderColor: colors.borderStrong, backgroundColor: colors.card },
  primary: { backgroundColor: colors.coralFill },
});
