import React from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

/** A soft wash behind the greeting that follows the demo clock: warm pink morning, golden afternoon, dusky sage evening. */
export function tintFor(minutes: number): { period: 'morning' | 'afternoon' | 'evening'; color: string } {
  if (minutes < 12 * 60) return { period: 'morning', color: 'rgba(244,199,207,.55)' };
  if (minutes < 17 * 60) return { period: 'afternoon', color: 'rgba(226,184,79,.38)' };
  return { period: 'evening', color: 'rgba(141,177,145,.4)' };
}
/** The same color at zero alpha, so the wash fades out without a grey/white fringe in dark mode. */
export function clear(c: string): string {
  const m = c.match(/^rgba?\(([^)]+)\)$/i);
  if (m) { const [r, g, b] = m[1].split(',').map((x) => x.trim()); return `rgba(${r},${g},${b},0)`; }
  const h = c.match(/^#([0-9a-f]{6})$/i);
  if (h) { const n = parseInt(h[1], 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},0)`; }
  return 'transparent';
}
/** `accent` (the selected pet's tint) is blended in, so switching pets changes the mood a little. Omit it in quiet mode. */
export function TimeTint({ minutes, accent }: { minutes: number; accent?: string }) {
  const { color } = tintFor(minutes);
  return (
    <View pointerEvents="none" style={s.wrap}>
      <LinearGradient colors={[color, clear(color)]} style={StyleSheet.absoluteFill} />
      {accent ? <View style={[StyleSheet.absoluteFill, { opacity: 0.7 }]}><LinearGradient colors={[accent, clear(accent)]} start={{ x: 1, y: 0 }} end={{ x: 0.3, y: 1 }} style={StyleSheet.absoluteFill} /></View> : null}
    </View>
  );
}
const s = StyleSheet.create({ wrap: { position: 'absolute', top: 0, left: 0, right: 0, height: 280 } });
