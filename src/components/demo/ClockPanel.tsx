import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Button } from '../Button';
import { Text } from '../ScaledText';
import { resetDemoAndGo } from '../../data/demoActions';
import { clockInfo } from '../../data/demoClock';
import { useClock } from '../../data/clockStore';
import { advanceDay, scenarioList, startScenario } from '../../data/scenarioActions';
import { useScenario } from '../../data/scenarios';
import { colors, fonts, radius } from '../../theme';
import { TODAY_LABEL } from '../../data/today';

/** Demo clock (Advance / Reset) and the three guided scenarios. Used by the presenter panel and the floating menu. */
export function ClockPanel() {
  useClock();
  const info = clockInfo();
  const { active } = useScenario();
  return (
    <View style={{ gap: 10 }}>
      <View style={s.clock} accessibilityLiveRegion="polite">
        <Text style={s.label}>Demo time · {TODAY_LABEL}</Text>
        <Text style={s.time}>{info.time}</Text>
        <Text style={s.next}>{info.next ? `Next: ${info.next.label}` : 'End of the demo day'}</Text>
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <View style={{ flex: 1 }}><Button label="Advance" height={44} fontSize={15} disabled={info.finished} onPress={advanceDay} /></View>
        <View style={{ flex: 1 }}><Button label="Reset day" variant="outline" height={44} fontSize={15} onPress={resetDemoAndGo} /></View>
      </View>
      <Text style={s.label}>Scenarios</Text>
      {scenarioList.map((sc) => (
        <View key={sc.id} style={s.sc}>
          <View style={{ flex: 1, gap: 1 }}>
            <Text style={s.scName}>{sc.name}</Text>
            <Text style={s.scBlurb}>{sc.blurb}</Text>
          </View>
          <Button label={active === sc.id ? 'Restart' : 'Start'} variant="dark" height={44} fontSize={14} accessibilityLabel={`Start scenario: ${sc.name}`} onPress={() => startScenario(sc.id)} />
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  clock: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: 12, gap: 2 },
  label: { fontFamily: fonts.bodyXBold, fontSize: 13, letterSpacing: 1, textTransform: 'uppercase', color: colors.coral },
  time: { fontFamily: fonts.heading, fontSize: 24, color: colors.charcoal },
  next: { fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 18, color: colors.text3 },
  sc: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.surface, borderRadius: radius.lg, padding: 10 },
  scName: { fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal },
  scBlurb: { fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 16, color: colors.text3 },
});
