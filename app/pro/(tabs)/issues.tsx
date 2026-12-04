import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../../../src/components/ScaledText';
import { proStore } from '../../../src/data/proStore';
import { useTopPad } from '../../../src/nav';
import { colors, fonts, radius, type, cardEdge } from '../../../src/theme';

export default function ProIssues() {
  const top = useTopPad();
  const { issues } = proStore.use();
  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={{ paddingTop: top, paddingHorizontal: 16, paddingBottom: 24, gap: 12 }}>
        <Text accessibilityRole="header" style={type.h1}>Issues</Text>
        <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.text3 }}>Problems you reported today. The Care Coordinator contacts the owner.</Text>
        {issues.length === 0 ? (
          <View style={[styles.card, { alignItems: 'center', paddingVertical: 28 }]}>
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal }}>Nothing reported</Text>
            <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>Use “Something wrong?” inside a visit.</Text>
          </View>
        ) : (
          issues.map((i) => (
            <View key={i.id} style={[styles.card, { backgroundColor: colors.pinkTint }]}>
              <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.coralPressed }}>{i.label}</Text>
              <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text2 }}>{i.household} household · sent to the Care Coordinator</Text>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 16, gap: 4, ...cardEdge },
});
