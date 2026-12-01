import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from './ScaledText';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { colors, fonts } from '../theme';
import { useReduceMotion } from '../theme/useReduceMotion';

export type Segment = { id: string; label: string; amount: number; color: string };

function Seg({ pct, color, index }: { pct: number; color: string; index: number }) {
  const reduce = useReduceMotion();
  const w = useSharedValue(reduce ? pct : 0);
  useEffect(() => {
    w.value = reduce ? pct : withDelay(index * 70, withTiming(pct, { duration: 600 }));
  }, [pct, index, reduce, w]);
  const style = useAnimatedStyle(() => ({ width: `${w.value}%` }));
  return <Animated.View style={[{ height: 18, backgroundColor: color, borderRightWidth: 2, borderRightColor: colors.card }, style]} />;
}

/** Horizontal stacked bar, one segment per service sized by its monthly amount, with a legend. */
export function BreakdownBar({ segments }: { segments: Segment[] }) {
  const total = segments.reduce((a, s) => a + s.amount, 0);
  const summary = segments.map((s) => `${s.label} ${s.amount} dollars`).join(', ');
  return (
    <View style={{ gap: 12 }} accessible accessibilityRole="image" accessibilityLabel={`Monthly breakdown by service, demonstration pricing. ${summary || 'No services selected.'}`}>
      <View style={styles.track}>
        {total > 0 ? segments.map((s, i) => <Seg key={s.id} pct={(s.amount / total) * 100} color={s.color} index={i} />) : null}
      </View>
      <View style={styles.legend}>
        {segments.map((s) => (
          <View key={s.id} style={styles.legendItem}>
            <View style={[styles.dot, { backgroundColor: s.color }]} />
            <Text style={styles.legendTxt}>{s.label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: 18, borderRadius: 9, backgroundColor: colors.border, overflow: 'hidden', flexDirection: 'row' },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  legendTxt: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.text2 },
});
