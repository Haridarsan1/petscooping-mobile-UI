import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../../src/components/ScaledText';
import { BackButton } from '../../src/components/BackButton';
import { ILLUSTRATION_NAMES, Illustration } from '../../src/components/illustrations';
import { useTopPad } from '../../src/nav';
import { colors, fonts, type } from '../../src/theme';

/** Design gallery of the object illustrations (light and dark follow the app theme). */
export default function IllustrationGallery() {
  const top = useTopPad();
  return (
    <View style={{ flex: 1, backgroundColor: colors.cream }}>
      <ScrollView contentContainerStyle={{ paddingTop: top, paddingHorizontal: 20, paddingBottom: 40, gap: 16 }}>
        <BackButton fallback="/" />
        <Text accessibilityRole="header" style={type.h1}>Illustrations</Text>
        <View style={styles.grid}>
          {ILLUSTRATION_NAMES.map((n) => (
            <View key={n} style={styles.cell}>
              <Illustration name={n} size={72} label={n} />
              <Text style={{ fontFamily: fonts.bodyBold, fontSize: 13, color: colors.text2 }}>{n}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}
const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  cell: { width: '30%', flexGrow: 1, alignItems: 'center', gap: 6, backgroundColor: colors.card, borderRadius: 20, paddingVertical: 14 },
});
