import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { BlurView } from 'expo-blur';
import Animated, { Extrapolation, SharedValue, interpolate, useAnimatedStyle } from 'react-native-reanimated';
import { Text } from '../ScaledText';
import { colors, fonts } from '../../theme';
import { useReduceMotion } from '../../theme/useReduceMotion';

/**
 * Compact bar that fades in once a large title has scrolled away. Frosted (blur) behind the text on phones and
 * with backdrop-filter on the web. Pass the scroll offset shared value and the top safe padding.
 */
export function CollapsingBar({ scrollY, top, title, right, from = 70, to = 120 }: { scrollY: SharedValue<number>; top: number; title: string; right?: React.ReactNode; from?: number; to?: number }) {
  const reduce = useReduceMotion();
  const st = useAnimatedStyle(() => {
    const k = interpolate(scrollY.value, [from, to], [0, 1], Extrapolation.CLAMP);
    return { opacity: k, transform: [{ translateY: reduce ? 0 : (1 - k) * -8 }] };
  });
  const h = Math.max(52, top - 8) + 44;
  return (
    <Animated.View pointerEvents="box-none" style={[s.bar, { height: h }, st]}>
      {Platform.OS === 'web' ? (
        <View style={[StyleSheet.absoluteFill, ({ backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)', backgroundColor: 'color-mix(in srgb, var(--pk-cream) 78%, transparent)' } as object)]} />
      ) : (
        <BlurView intensity={40} tint="default" style={StyleSheet.absoluteFill} />
      )}
      <View style={[s.row, { paddingTop: Math.max(52, top) - 20 }]}>
        <Text accessibilityRole="header" numberOfLines={1} style={s.title}>{title}</Text>
        {right}
      </View>
      <View style={s.line} />
    </Animated.View>
  );
}
const s = StyleSheet.create({
  bar: { position: 'absolute', left: 0, right: 0, top: 0, zIndex: 8, justifyContent: 'flex-end' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingBottom: 10, gap: 8 },
  title: { flex: 1, fontFamily: fonts.heading, fontSize: 16, color: colors.charcoal },
  line: { height: 1, backgroundColor: colors.border },
});
