import React, { useState } from 'react';
import { LayoutChangeEvent, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { Text } from '../ScaledText';
import { AnimatedPressable } from './AnimatedPressable';
import { colors, fonts } from '../../theme';
import { spring } from '../../theme/motion';
import { useReduceMotion } from '../../theme/useReduceMotion';

type Props<T extends string> = { options: [T, string][]; value: T; onChange: (v: T) => void; label: string; dark?: boolean; /** tighter segments, for five or more options */ compact?: boolean };

/** Segmented control whose highlight slides to the chosen segment (instant with reduce motion). */
export function SlidingSegmentedControl<T extends string>({ options, value, onChange, label, compact }: Props<T>) {
  const reduce = useReduceMotion();
  const [rects, setRects] = useState<Record<string, { x: number; w: number }>>({});
  const x = useSharedValue(0);
  const w = useSharedValue(0);
  const idx = options.findIndex(([id]) => id === value);
  const cur = rects[value];
  React.useEffect(() => {
    if (!cur) return;
    if (reduce || w.value === 0) {
      x.value = cur.x;
      w.value = cur.w;
    } else {
      x.value = withSpring(cur.x, spring.snappy);
      w.value = withSpring(cur.w, spring.snappy);
    }
  }, [cur, reduce, x, w, idx]);
  const pill = useAnimatedStyle(() => ({ width: w.value, transform: [{ translateX: x.value }], opacity: w.value > 0 ? 1 : 0 }));
  const onLay = (id: string) => (e: LayoutChangeEvent) => {
    const { x: lx, width } = e.nativeEvent.layout;
    setRects((r) => (r[id]?.x === lx && r[id]?.w === width ? r : { ...r, [id]: { x: lx, w: width } }));
  };
  return (
    <View accessibilityRole="tablist" accessibilityLabel={label} style={s.track}>
      <Animated.View pointerEvents="none" style={[s.pill, pill]} />
      {options.map(([id, l]) => (
        <AnimatedPressable key={id} accessibilityRole="tab" accessibilityState={{ selected: value === id }} onLayout={onLay(id)} onPress={() => onChange(id)} haptic="select" scaleTo={0.96} style={[s.seg, compact ? { paddingHorizontal: 9 } : null]}>
          <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: value === id ? colors.charcoal : colors.text3 }}>{l}</Text>
        </AnimatedPressable>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  track: { flexDirection: 'row', alignSelf: 'flex-start', backgroundColor: colors.surface, borderRadius: 14, padding: 4, gap: 0 },
  pill: { position: 'absolute', top: 4, bottom: 4, left: 0, borderRadius: 11, backgroundColor: colors.card },
  seg: { minHeight: 44, paddingHorizontal: 14, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
});
