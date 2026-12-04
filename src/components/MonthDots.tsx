import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from './ScaledText';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { colors, fonts, cardEdge } from '../theme';
import { TODAY_MONTH, TODAY_YEAR } from '../data/today';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DOW = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export type DayMark = { color: string; label: string };

type Props = {
  year?: number;
  month?: number;
  /** day of month -> marks (one dot each, up to 3 are drawn) */
  marks: Record<number, DayMark[]>;
  /** the highlighted "today" (day of month) */
  today?: number;
  /** replay the dots when this changes */
  animateKey?: string | number;
};

/** Mini month calendar with colored dots under the days that have a visit. */
export function MonthDots({ year = TODAY_YEAR, month = TODAY_MONTH, marks, today, animateKey }: Props) {
  const first = new Date(year, month - 1, 1).getDay();
  const count = new Date(year, month, 0).getDate();
  const cells: (number | null)[] = [...Array(first).fill(null), ...Array.from({ length: count }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);

  const summary = Object.keys(marks)
    .map(Number)
    .sort((a, b) => a - b)
    .map((d) => `${MONTHS[month - 1].slice(0, 3)} ${d}: ${marks[d].map((m) => m.label).join(', ')}`)
    .join('. ');

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`${MONTHS[month - 1]} ${year} calendar. ${summary || 'No visits this month.'}`}
      style={styles.wrap}
    >
      <Text style={styles.title}>{MONTHS[month - 1]} {year}</Text>
      <View style={styles.grid}>
        {DOW.map((d, i) => (
          <Text key={i} style={styles.dow}>{d}</Text>
        ))}
        {cells.map((d, i) => {
          const m = d ? marks[d] ?? [] : [];
          return (
            <View key={i} style={styles.cell}>
              {d ? (
                <>
                  <View style={[styles.num, d === today ? { backgroundColor: colors.inverse } : null]}>
                    <Text style={{ fontFamily: m.length ? fonts.bodyXBold : fonts.bodyMedium, fontSize: 14, color: d === today ? '#fff' : m.length ? colors.charcoal : colors.text3 }}>{d}</Text>
                  </View>
                  <View style={styles.dots}>
                    {m.slice(0, 3).map((x, k) => (
                      <Animated.View key={`${animateKey}-${k}`} entering={ZoomIn.duration(300).delay((d % 7) * 40 + k * 60)} style={[styles.dot, { backgroundColor: x.color }]} />
                    ))}
                  </View>
                </>
              ) : null}
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { backgroundColor: colors.card, borderRadius: 22, padding: 14, gap: 8, ...cardEdge },
  title: { fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  dow: { width: `${100 / 7}%`, textAlign: 'center', fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.text3, paddingBottom: 4 },
  cell: { width: `${100 / 7}%`, height: 42, alignItems: 'center', gap: 1 },
  num: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  dots: { flexDirection: 'row', gap: 2, height: 6, alignItems: 'center' },
  dot: { width: 6, height: 6, borderRadius: 3 },
});
