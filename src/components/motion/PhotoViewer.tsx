import React, { useEffect, useRef, useState } from 'react';
import { Platform, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { FadeIn, FadeOut, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { Text } from '../ScaledText';
import { Portal } from '../overlay/SheetHost';
import { AnimatedPressable } from './AnimatedPressable';
import { fonts } from '../../theme';
import { spring } from '../../theme/motion';
import { useReduceMotion } from '../../theme/useReduceMotion';

export type ViewerPhoto = { source: number; caption: string };

function ZoomImage({ photo, w, h, onZoom }: { photo: ViewerPhoto; w: number; h: number; onZoom: (z: boolean) => void }) {
  const reduce = useReduceMotion();
  const scale = useSharedValue(1);
  const base = useSharedValue(1);
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const sx = useSharedValue(0);
  const sy = useSharedValue(0);
  const reset = () => {
    'worklet';
    scale.value = reduce ? 1 : withSpring(1, spring.gentle);
    tx.value = reduce ? 0 : withSpring(0, spring.gentle);
    ty.value = reduce ? 0 : withSpring(0, spring.gentle);
  };
  const pinch = Gesture.Pinch()
    .onStart(() => { base.value = scale.value; })
    .onUpdate((e) => { scale.value = Math.max(0.8, Math.min(4, base.value * e.scale)); })
    .onEnd(() => { if (scale.value < 1.05) reset(); });
  const pan = Gesture.Pan()
    .onStart(() => { sx.value = tx.value; sy.value = ty.value; })
    .onUpdate((e) => {
      if (scale.value <= 1.02) return;
      const lim = ((scale.value - 1) * w) / 2;
      tx.value = Math.max(-lim, Math.min(lim, sx.value + e.translationX));
      ty.value = Math.max(-lim, Math.min(lim, sy.value + e.translationY));
    });
  const dbl = Gesture.Tap().numberOfTaps(2).onEnd(() => {
    if (scale.value > 1.2) reset();
    else scale.value = reduce ? 2.5 : withSpring(2.5, spring.gentle);
  });
  const st = useAnimatedStyle(() => ({ transform: [{ translateX: tx.value }, { translateY: ty.value }, { scale: scale.value }] }));
  useEffect(() => { onZoom(false); }, [onZoom]);
  return (
    <GestureDetector gesture={Gesture.Simultaneous(pinch, pan, dbl)}>
      <Animated.View style={[{ width: w, height: h, alignItems: 'center', justifyContent: 'center' }, st]} accessible accessibilityLabel={photo.caption}>
        <Image source={photo.source} style={{ width: w, height: Math.min(h, w * 0.72) }} contentFit="contain" accessibilityLabel={photo.caption} />
      </Animated.View>
    </GestureDetector>
  );
}

/**
 * Full-screen photo viewer: swipe (or arrow keys / the arrow buttons) between photos, pinch or double-tap to zoom.
 * Escape or the Close button leaves. With reduce motion zoom changes are instant and the overlay only fades.
 */
export function PhotoViewer({ photos, start = 0, onClose }: { photos: ViewerPhoto[]; start?: number; onClose: () => void }) {
  const reduce = useReduceMotion();
  const { width, height } = useWindowDimensions();
  const [i, setI] = useState(start);
  const pager = useRef<React.ElementRef<typeof ScrollView>>(null);
  const W = Math.min(width, 520);
  const go = (n: number) => {
    const k = Math.max(0, Math.min(photos.length - 1, n));
    setI(k);
    pager.current?.scrollTo({ x: k * W, animated: !reduce });
  };
  useEffect(() => {
    pager.current?.scrollTo({ x: start * W, animated: false });
  }, [start, W]);
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') go(i + 1);
      if (e.key === 'ArrowLeft') go(i - 1);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  });
  return (
    <Portal layer="celebration">
    <Animated.View entering={FadeIn.duration(reduce ? 80 : 220)} exiting={FadeOut.duration(reduce ? 60 : 180)} style={s.root} accessibilityViewIsModal accessibilityLabel="Photo viewer">
      <View style={[s.stage, { width: W }]}>
        <ScrollView ref={pager} horizontal pagingEnabled showsHorizontalScrollIndicator={false} scrollEventThrottle={16} onMomentumScrollEnd={(e) => setI(Math.round(e.nativeEvent.contentOffset.x / W))} style={{ width: W }}>
          {photos.map((p, k) => <ZoomImage key={k} photo={p} w={W} h={height - 160} onZoom={() => {}} />)}
        </ScrollView>
        <Text accessibilityLiveRegion="polite" style={s.cap}>{photos[i].caption} · {i + 1} of {photos.length}</Text>
      </View>
      <View style={s.top}>
        <AnimatedPressable accessibilityRole="button" accessibilityLabel="Close photo viewer" onPress={onClose} style={s.btn}><Text style={s.btnTxt}>Close</Text></AnimatedPressable>
      </View>
      {photos.length > 1 ? (
        <View style={s.nav}>
          <AnimatedPressable accessibilityRole="button" accessibilityLabel="Previous photo" disabled={i === 0} onPress={() => go(i - 1)} style={[s.btn, i === 0 ? { opacity: 0.4 } : null]}><Text style={s.btnTxt}>‹</Text></AnimatedPressable>
          <AnimatedPressable accessibilityRole="button" accessibilityLabel="Next photo" disabled={i === photos.length - 1} onPress={() => go(i + 1)} style={[s.btn, i === photos.length - 1 ? { opacity: 0.4 } : null]}><Text style={s.btnTxt}>›</Text></AnimatedPressable>
        </View>
      ) : null}
    </Animated.View>
    </Portal>
  );
}
void withTiming;

const s = StyleSheet.create({
  root: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(10,10,12,.94)', alignItems: 'center', justifyContent: 'center' },
  stage: { alignItems: 'center', justifyContent: 'center' },
  cap: { fontFamily: fonts.bodyBold, fontSize: 13, color: '#fff', paddingTop: 8 },
  top: { position: 'absolute', top: 52, right: 16 },
  nav: { position: 'absolute', bottom: 40, flexDirection: 'row', gap: 16 },
  btn: { minHeight: 44, minWidth: 44, paddingHorizontal: 16, borderRadius: 22, backgroundColor: 'rgba(255,255,255,.16)', alignItems: 'center', justifyContent: 'center' },
  btnTxt: { fontFamily: fonts.bodyXBold, fontSize: 18, color: '#fff' },
});
