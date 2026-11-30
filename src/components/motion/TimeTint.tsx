import React from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

/** A soft wash behind the greeting that follows the demo clock: warm pink morning, golden afternoon, dusky sage evening. */
export function tintFor(minutes: number): { period: 'morning' | 'afternoon' | 'evening'; color: string } {
  if (minutes < 12 * 60) return { period: 'morning', color: 'rgba(244,199,207,.55)' };
  if (minutes < 17 * 60) return { period: 'afternoon', color: 'rgba(226,184,79,.38)' };
  return { period: 'evening', color: 'rgba(141,177,145,.4)' };
}
export function TimeTint({ minutes }: { minutes: number }) {
  const { color } = tintFor(minutes);
  return (
    <View pointerEvents="none" style={s.wrap}>
      <LinearGradient colors={[color, 'rgba(255,255,255,0)']} style={StyleSheet.absoluteFill} />
    </View>
  );
}
const s = StyleSheet.create({ wrap: { position: 'absolute', top: 0, left: 0, right: 0, height: 280 } });
