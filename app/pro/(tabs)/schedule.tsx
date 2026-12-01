import React from 'react';
import { ScreenSkeleton } from '../../../src/components/ScreenSkeleton';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../../../src/components/ScaledText';
import { api } from '../../../src/data/api';
import { useApi } from '../../../src/data/useApi';
import { useTopPad } from '../../../src/nav';
import { colors, fonts, radius, type } from '../../../src/theme';

export default function ProSchedule() {
  const top = useTopPad();
  const data = useApi(() => api.getRoute(), []);
  if (!data) return <ScreenSkeleton variant="pro" />;
  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={{ paddingTop: top, paddingHorizontal: 16, paddingBottom: 24, gap: 12 }}>
        <Text accessibilityRole="header" style={type.h1}>Schedule</Text>
        <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.text3 }}>{data.profile.route} · demo week</Text>
        {data.schedule.map(([day, n]) => (
          <View key={day} style={styles.row}>
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal }}>{day}{day === 'Fri' ? ' · today' : ''}</Text>
            <Text style={{ fontFamily: fonts.bodyBold, fontSize: 14, color: colors.text2 }}>{n} visits</Text>
          </View>
        ))}
        <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 12, lineHeight: 18, color: colors.text3 }}>Demonstration data. Shift changes and time off arrive with the live app.</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  row: { backgroundColor: colors.card, borderRadius: radius.lg, paddingVertical: 16, paddingHorizontal: 16, flexDirection: 'row', justifyContent: 'space-between', minHeight: 56, alignItems: 'center' },
});
