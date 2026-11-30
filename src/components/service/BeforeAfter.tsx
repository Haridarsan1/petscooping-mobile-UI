import React, { useCallback, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Text } from '../ScaledText';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { Image } from 'expo-image';
import { realYardPhotos } from '../../data/yardPhotos';
import { colors, fonts, radius } from '../../theme';
import { useReduceMotion } from '../../theme/useReduceMotion';

const H = 220;
const KNOB = 44;
const STEP = 10;
const clampPct = (n: number) => Math.max(2, Math.min(98, Math.round(n)));

const Label = ({ text, side }: { text: string; side: 'left' | 'right' }) => (
  <View pointerEvents="none" style={[styles.label, side === 'left' ? { left: 10 } : { right: 10 }]}>
    <Text style={styles.labelTxt}>{text}</Text>
  </View>
);

/**
 * Before / after comparison of the sample yard photos. Drag the handle (or use arrow keys, or the
 * increase / decrease screen-reader actions). With reduce motion on, the two photos are shown side by side.
 */
type Photos = { before: number; after: number };

export function BeforeAfter({ photos }: { photos: Photos }) {
  const reduce = useReduceMotion();
  const [w, setW] = useState(0);
  const [pct, setPct] = useState(50);
  const [focused, setFocused] = useState(false);
  const pos = useSharedValue(0.5);

  const set = useCallback((p: number) => {
    const c = clampPct(p);
    pos.value = c / 100;
    setPct(c);
  }, [pos]);

  const pan = Gesture.Pan()
    .minDistance(0)
    .onBegin((e) => {
      if (w > 0) pos.value = Math.max(0.02, Math.min(0.98, e.x / w));
    })
    .onUpdate((e) => {
      if (w > 0) pos.value = Math.max(0.02, Math.min(0.98, e.x / w));
    })
    .onEnd(() => {
      runOnJS(setPct)(clampPct(pos.value * 100));
    });

  const clip = useAnimatedStyle(() => ({ width: pos.value * w }));
  const knob = useAnimatedStyle(() => ({ transform: [{ translateX: pos.value * w - KNOB / 2 }] }));

  if (reduce) {
    return (
      <View style={styles.sideBySide} accessible={false}>
        {(['before', 'after'] as const).map((k) => (
          <View key={k} style={styles.half}>
            <Image source={photos[k]} style={StyleSheet.absoluteFill} contentFit="cover" accessibilityLabel={`Photo: the yard ${k} a visit`} />
            <Label text={k === 'before' ? 'Before' : 'After'} side="left" />
          </View>
        ))}
      </View>
    );
  }

  const keys = Platform.OS === 'web'
    ? ({
        onKeyDown: (e: { key: string; preventDefault: () => void }) => {
          const k = e.key;
          if (k === 'ArrowLeft' || k === 'ArrowDown') { e.preventDefault(); set(pct - STEP); }
          else if (k === 'ArrowRight' || k === 'ArrowUp') { e.preventDefault(); set(pct + STEP); }
          else if (k === 'Home') { e.preventDefault(); set(0); }
          else if (k === 'End') { e.preventDefault(); set(100); }
        },
        tabIndex: 0,
        'aria-valuemin': 0,
        'aria-valuemax': 100,
        'aria-valuenow': pct,
        'aria-valuetext': `${pct} percent before, ${100 - pct} percent after`,
      } as object)
    : {};

  return (
    <GestureDetector gesture={pan}>
      <View
        focusable
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel="Before and after yard photos. Drag the divider."
        accessibilityValue={{ min: 0, max: 100, now: pct, text: `${pct} percent before, ${100 - pct} percent after` }}
        accessibilityActions={[{ name: 'increment', label: 'Show more before' }, { name: 'decrement', label: 'Show more after' }]}
        onAccessibilityAction={(e) => set(pct + (e.nativeEvent.actionName === 'increment' ? STEP : -STEP))}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onLayout={(e) => setW(e.nativeEvent.layout.width)}
        style={[styles.box, focused ? styles.focus : null]}
        {...keys}
      >
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <Image source={photos.after} style={StyleSheet.absoluteFill} contentFit="cover" accessibilityLabel="" />
        </View>
        <Animated.View pointerEvents="none" style={[styles.clip, clip]}>
          <Image source={photos.before} style={{ width: w, height: H }} contentFit="cover" accessibilityLabel="" />
        </Animated.View>
        <Label text="Before" side="left" />
        <Label text="After" side="right" />
        <Animated.View pointerEvents="none" style={[styles.handle, knob]}>
          <View style={styles.line} />
          <View style={styles.knob}><Text style={styles.arrows}>‹ ›</Text></View>
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  box: { height: H, borderRadius: radius.xl, overflow: 'hidden', backgroundColor: colors.surface, borderWidth: 2, borderColor: 'transparent' },
  focus: { borderColor: colors.charcoal },
  clip: { position: 'absolute', left: 0, top: 0, bottom: 0, overflow: 'hidden' },
  label: { position: 'absolute', top: 10, backgroundColor: 'rgba(35,35,38,.72)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  labelTxt: { fontFamily: fonts.bodyXBold, fontSize: 12, color: '#fff' },
  handle: { position: 'absolute', top: 0, bottom: 0, left: 0, width: KNOB, alignItems: 'center', justifyContent: 'center' },
  line: { position: 'absolute', top: 0, bottom: 0, width: 3, backgroundColor: colors.card },
  knob: { width: KNOB, height: KNOB, borderRadius: KNOB / 2, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', ...(Platform.OS === 'web' ? ({ boxShadow: '0 2px 8px rgba(35,35,38,.35)' } as object) : null) },
  arrows: { fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.charcoal },
  sideBySide: { flexDirection: 'row', gap: 8 },
  half: { flex: 1, height: 160, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.surface },
});

/** Section used on the yard care detail page. Renders nothing until the real photos exist. */
export function BeforeAfterSection() {
  const reduce = useReduceMotion();
  if (!realYardPhotos) return null;
  return (
    <View style={{ gap: 12 }}>
      <Text accessibilityRole="header" style={{ fontFamily: fonts.bodyXBold, fontSize: 17, color: colors.charcoal }}>Before and after</Text>
      <BeforeAfter photos={realYardPhotos} />
      <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 12, lineHeight: 18, color: colors.text3 }}>
        {reduce ? 'Shown side by side because reduce motion is on.' : Platform.OS === 'web' ? 'Drag the handle or use the arrow keys to compare.' : 'Drag the handle to compare.'}
      </Text>
    </View>
  );
}
