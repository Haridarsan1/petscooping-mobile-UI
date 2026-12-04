import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../ScaledText';
import { usePathname } from 'expo-router';
import { Button } from '../Button';
import { goNextStop, resetDemoAndGo, startTour } from '../../data/demoActions';
import { notesFor } from '../../data/presenterNotes';
import { chunky, colors, fonts, radius, cardEdge } from '../../theme';
import { AccountCard } from './AccountCard';
import { OfflineToggle } from './OfflineToggle';
import { ClockPanel } from './ClockPanel';
import { StateToggle } from './StateToggle';

export const PANEL_WIDTH = 340;

/** Side panel beside the phone frame (screens wider than 1000 px): what this screen demonstrates and demo controls. */
export function PresenterPanel() {
  const pathname = usePathname();
  const note = notesFor(pathname);
  return (
    <View style={styles.wrap} accessibilityRole="complementary" accessibilityLabel="Presenter panel">
      <ScrollView contentContainerStyle={[styles.card, chunky]} showsVerticalScrollIndicator={false}>
        <View style={{ gap: 2 }}>
          <Text style={styles.eyebrow}>PawKeep · Demo</Text>
          <Text style={styles.small}>Demonstration pricing and data. Nothing here is a real booking or payment.</Text>
        </View>
        <AccountCard />
        <OfflineToggle />
        <ClockPanel />
        <StateToggle />
        <View style={styles.rule} />
        <View style={{ gap: 4 }}>
          <Text style={styles.label}>You are looking at</Text>
          <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={styles.screen}>{note.screen}</Text>
        </View>
        <View style={{ gap: 8 }}>
          <Text style={styles.label}>What it demonstrates</Text>
          {note.bullets.map((b) => (
            <View key={b} style={{ flexDirection: 'row', gap: 8 }}>
              <View style={styles.dot} />
              <Text style={styles.bullet}>{b}</Text>
            </View>
          ))}
        </View>
        {note.tryThis ? (
          <View style={styles.try}>
            <Text style={styles.tryLabel}>Try this</Text>
            <Text style={styles.tryTxt}>{note.tryThis}</Text>
          </View>
        ) : null}
        <View style={{ gap: 8 }}>
          <Button label="Next stop" height={48} fontSize={16} onPress={() => goNextStop(pathname)} />
          <Button label="Take the tour" variant="dark" height={48} fontSize={16} onPress={startTour} />
          <Button label="Reset demo" variant="outline" height={48} fontSize={16} onPress={resetDemoAndGo} />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: PANEL_WIDTH, alignSelf: 'stretch', justifyContent: 'center', paddingVertical: 24, paddingRight: 24, maxHeight: '100%' },
  card: { backgroundColor: colors.card, borderRadius: radius.xl, padding: 20, gap: 18, ...cardEdge },
  eyebrow: { fontFamily: fonts.heading, fontSize: 16, color: colors.charcoal },
  small: { fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 17, color: colors.text3 },
  rule: { height: 1, backgroundColor: colors.border },
  label: { fontFamily: fonts.bodyXBold, fontSize: 13, letterSpacing: 1, textTransform: 'uppercase', color: colors.coral },
  screen: { fontFamily: fonts.heading, fontSize: 20, color: colors.charcoal },
  bullet: { flex: 1, fontFamily: fonts.bodyMedium, fontSize: 15, lineHeight: 20, color: colors.text2 },
  try: { backgroundColor: colors.goldTint, borderRadius: radius.lg, padding: 12, gap: 4 },
  tryLabel: { fontFamily: fonts.bodyXBold, fontSize: 13, letterSpacing: 1, textTransform: 'uppercase', color: colors.goldDark },
  tryTxt: { fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 19, color: colors.goldDark },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.sage, marginTop: 7 },
});
