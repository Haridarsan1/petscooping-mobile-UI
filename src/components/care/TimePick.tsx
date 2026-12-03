import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { AnimatedPressable as Pressable } from '../motion/AnimatedPressable';
import { Text } from '../ScaledText';
import { fmtMin } from '../../data/careCore';
import { colors, fonts } from '../../theme';

/** Time of day with the platform's own picker (iOS wheel, Android clock dialog). The web build uses TimePick.web.tsx. */
export type TimePickProps = { minutes: number; onChange: (minutes: number) => void; label: string; max?: number };

const toDate = (m: number) => { const d = new Date(); d.setHours(Math.floor(m / 60), m % 60, 0, 0); return d; };
const fromDate = (d: Date) => d.getHours() * 60 + d.getMinutes();

export function TimePick({ minutes, onChange, label, max }: TimePickProps) {
  const apply = (d?: Date) => { if (d) onChange(max !== undefined ? Math.min(max, fromDate(d)) : fromDate(d)); };
  if (Platform.OS === 'android') {
    return (
      <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${fmtMin(minutes)}. Change`} onPress={() => DateTimePickerAndroid.open({ value: toDate(minutes), mode: 'time', is24Hour: false, onChange: (_e, d) => apply(d) })} style={styles.btn}>
        <Text style={styles.txt}>{fmtMin(minutes)}</Text>
      </Pressable>
    );
  }
  return (
    <View style={styles.ios} accessible accessibilityLabel={`${label}: ${fmtMin(minutes)}`}>
      <DateTimePicker value={toDate(minutes)} mode="time" display="compact" onChange={(_e, d) => apply(d)} accentColor={colors.coral} />
    </View>
  );
}

const styles = StyleSheet.create({
  btn: { minHeight: 52, minWidth: 160, paddingHorizontal: 20, borderRadius: 16, borderWidth: 2, borderColor: colors.borderStrong, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  txt: { fontFamily: fonts.bodyXBold, fontSize: 22, color: colors.charcoal },
  ios: { minHeight: 52, alignItems: 'center', justifyContent: 'center' },
});
