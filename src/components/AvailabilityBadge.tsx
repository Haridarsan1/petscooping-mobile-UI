import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from './ScaledText';
import { availabilityLabel, isCovered } from '../data/coverage';
import { DEMO_HOME_ZIP } from '../data/demo';
import { colors, fonts } from '../theme';

/** "Available in 78704 · demo": coverage for the household's ZIP, from the demo coverage list. */
export function AvailabilityBadge({ zip = DEMO_HOME_ZIP }: { zip?: string }) {
  const ok = isCovered(zip);
  return (
    <View style={[styles.pill, { backgroundColor: ok ? colors.sageLight : colors.goldTint }]} accessible accessibilityLabel={availabilityLabel(zip)}>
      <View style={[styles.dot, { backgroundColor: ok ? colors.sage : colors.gold }]} />
      <Text style={[styles.txt, { color: ok ? colors.sageDark : colors.goldDark }]}>{availabilityLabel(zip)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  dot: { width: 7, height: 7, borderRadius: 4 },
  txt: { fontFamily: fonts.bodyXBold, fontSize: 11.5 },
});
