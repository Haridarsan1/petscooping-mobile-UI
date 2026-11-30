import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { AnimatedPressable as Pressable } from '../motion/AnimatedPressable';
import { Text } from '../ScaledText';
import { Button } from '../Button';
import { resetDemoAndGo, startTour } from '../../data/demoActions';
import { colors, fonts, radius, shadows } from '../../theme';
import { AccountCard } from './AccountCard';
import { OfflineToggle } from './OfflineToggle';
import { ClockPanel } from './ClockPanel';
import { StateToggle } from './StateToggle';

/** Small floating menu used where the presenter panel does not fit: Reset demo, tour and the app switcher. */
/** `edge`: tucked against the phone's left edge (inside the app, so it never covers buttons); otherwise a chip at `bottom`. */
export function DemoMenu({ bottom = 24, edge = false, right = false }: { bottom?: number; edge?: boolean; right?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <View pointerEvents="box-none" style={[styles.wrap, edge ? { top: '38%', left: 0 } : right ? { bottom, left: undefined, right: 12, alignItems: 'flex-end' } : { bottom }]}>
      {open ? (
        <View style={[styles.menu, shadows.card, edge ? { marginLeft: 12 } : null]}>
          <ScrollView style={{ maxHeight: 460 }} contentContainerStyle={{ gap: 8 }} showsVerticalScrollIndicator={false}>
          <AccountCard compact onSwitch={() => setOpen(false)} />
          <OfflineToggle />
          <ClockPanel />
          <StateToggle />
          <Button label="Take the tour" variant="dark" height={44} fontSize={14} onPress={() => { setOpen(false); startTour(); }} />
          <Button label="Reset demo" variant="outline" height={44} fontSize={14} onPress={() => { setOpen(false); resetDemoAndGo(); }} />
          <Text style={styles.note}>Demonstration pricing and data.</Text>
          </ScrollView>
        </View>
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={open ? 'Close demo menu' : 'Open demo menu'}
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((o) => !o)}
        style={[styles.fab, shadows.chip, edge ? styles.fabEdge : null]}
      >
        <Text style={styles.fabTxt}>{open ? '×' : edge ? '⋯' : 'Demo'}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 12, zIndex: 900, alignItems: 'flex-start', gap: 8, maxWidth: 300 },
  fab: { minWidth: 44, height: 44, paddingHorizontal: 12, borderRadius: 22, backgroundColor: colors.inverse, alignItems: 'center', justifyContent: 'center', opacity: 0.92 },
  fabTxt: { fontFamily: fonts.bodyXBold, fontSize: 13, color: '#fff' },
  fabEdge: { width: 44, marginLeft: -18, paddingLeft: 18, borderRadius: 22 },
  menu: { width: 280, backgroundColor: colors.card, borderRadius: radius.xl, padding: 12, gap: 8 },
  note: { fontFamily: fonts.bodyMedium, fontSize: 11.5, color: colors.text3, textAlign: 'center' },
});
