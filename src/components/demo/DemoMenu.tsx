import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { AnimatedPressable as Pressable } from '../motion/AnimatedPressable';
import { Text } from '../ScaledText';
import { Button } from '../Button';
import { resetDemoAndGo, startTour } from '../../data/demoActions';
import { chunky, colors, fonts, pressEdge, radius } from '../../theme';
import { AccountCard } from './AccountCard';
import { OfflineToggle } from './OfflineToggle';
import { ClockPanel } from './ClockPanel';
import { StateToggle } from './StateToggle';

/** Small floating menu used where the presenter panel does not fit: Reset demo, tour and the app switcher. */
/** `edge`: a small pill in the bottom safe area (presenter mode only, so it never covers content); otherwise a chip at `bottom`. */
export function DemoMenu({ bottom = 24, edge = false, right = false }: { bottom?: number; edge?: boolean; right?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <View pointerEvents="box-none" style={[styles.wrap, edge ? { bottom: 2, left: 8, flexDirection: 'column-reverse' } : right ? { bottom, left: undefined, right: 12, alignItems: 'flex-end' } : { bottom }]}>
      {open ? (
        <View style={[styles.menu, chunky, null]}>
          <ScrollView style={{ maxHeight: 460 }} contentContainerStyle={{ gap: 8 }} showsVerticalScrollIndicator={false}>
          <AccountCard compact onSwitch={() => setOpen(false)} />
          <OfflineToggle />
          <ClockPanel />
          <StateToggle />
          <Button label="Take the tour" variant="dark" height={44} fontSize={15} onPress={() => { setOpen(false); startTour(); }} />
          <Button label="Reset demo" variant="outline" height={44} fontSize={15} onPress={() => { setOpen(false); resetDemoAndGo(); }} />
          <Text style={styles.note}>Demonstration pricing and data.</Text>
          </ScrollView>
        </View>
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={open ? 'Close demo menu' : 'Open demo menu'}
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((o) => !o)}
        style={[styles.fab, pressEdge, edge ? styles.fabEdge : null]}
      >
        <Text style={styles.fabTxt}>{open ? '×' : edge ? '⋯' : 'Demo'}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 12, zIndex: 900, alignItems: 'flex-start', gap: 8, maxWidth: 300 },
  fab: { minWidth: 44, height: 44, paddingHorizontal: 12, borderRadius: 22, backgroundColor: colors.inverse, alignItems: 'center', justifyContent: 'center', opacity: 0.92 },
  fabTxt: { fontFamily: fonts.bodyXBold, fontSize: 14, color: '#fff' },
  fabEdge: { width: 44, height: 22, minWidth: 44, borderRadius: 11, opacity: 0.6 },
  menu: { width: 280, backgroundColor: colors.card, borderRadius: radius.xl, padding: 12, gap: 8 },
  note: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3, textAlign: 'center' },
});
