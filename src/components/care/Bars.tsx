import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../ScaledText';
import type { Series } from '../../data/careCore';
import { colors, fonts, cardEdge } from '../../theme';

/** A small bar chart: one bar per day, the number printed on top of the tallest. A day with no logs is an empty bar, never a guess. */
export function Bars({ title, data, color, unit, extra, legend, height = 84 }: { title: string; data: Series; color: string; unit: string; extra?: Series; extraColor?: string; legend?: string; height?: number }) {
  const max = Math.max(1, ...data.map((d) => d.value + (extra?.find((x) => x.day === d.day)?.value ?? 0)));
  const total = data.reduce((s, d) => s + d.value, 0);
  const sum = `${title}: ${total} ${unit} in ${data.length} days`;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={sum} style={styles.card}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.total}>{total} {unit}</Text>
      </View>
      <View style={[styles.plot, { height }]}>
        {data.map((d) => {
          const x = extra?.find((e) => e.day === d.day)?.value ?? 0;
          return (
            <View key={d.day} style={styles.col}>
              {x ? <View style={{ height: (x / max) * height, backgroundColor: colors.coral, borderRadius: 3, minHeight: 3 }} /> : null}
              {d.value ? <View style={{ height: (d.value / max) * height, backgroundColor: color, borderRadius: 3, minHeight: 3 }} /> : <View style={{ height: 3, backgroundColor: colors.border, borderRadius: 2 }} />}
            </View>
          );
        })}
      </View>
      {legend ? <Text style={styles.legend}>{legend}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: 22, padding: 14, gap: 10, ...cardEdge },
  title: { fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal },
  legend: { fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.text2 },
  total: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.text2 },
  plot: { flexDirection: 'row', alignItems: 'flex-end', gap: 2 },
  col: { flex: 1, justifyContent: 'flex-end', gap: 1 },
});
