import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../ScaledText';
import { REMINDER_DAYS, remindersFor, reminderText, usePros } from '../../data/pros';
import { useRecords } from '../../data/petRecords';
import { colors, fonts, radius } from '../../theme';

/** A Pro sees this from 30 days before one of their credentials or insurance runs out. */
export function ExpiryBanner({ staffId }: { staffId: string }) {
  useRecords(); usePros();
  const list = remindersFor(staffId);
  if (list.length === 0) return null;
  return (
    <View accessibilityRole="alert" style={s.box}>
      <Text style={s.title}>Renew soon · within {REMINDER_DAYS} days</Text>
      {list.map((r) => <Text key={r.id} style={s.line}>{reminderText(r)}. Upload the new one in Me.</Text>)}
    </View>
  );
}

const s = StyleSheet.create({
  box: { backgroundColor: colors.goldTint, borderRadius: radius.lg, padding: 14, gap: 4 },
  title: { fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.goldDark },
  line: { fontFamily: fonts.bodyBold, fontSize: 13, lineHeight: 18, color: colors.goldDark },
});
