import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { AnimatedPressable as Pressable } from '../../src/components/motion/AnimatedPressable';
import { BackButton } from '../../src/components/BackButton';
import { Badge } from '../../src/components/Badge';
import { Button } from '../../src/components/Button';
import { serviceColor } from '../../src/theme/serviceColors';
import { ServiceHeader } from '../../src/components/service/ServiceHeader';
import { ProChip } from '../../src/components/ProChip';
import { Text } from '../../src/components/ScaledText';
import { usd } from '../../src/data/booking';
import { programsFor, perSession, usePrograms } from '../../src/data/programs';
import { useRecords } from '../../src/data/petRecords';
import { usePros } from '../../src/data/pros';
import { VET_NOTE } from '../../src/data/servicesContent';
import { go, useTopPad } from '../../src/nav';
import { colors, fonts, radius } from '../../src/theme';

/** Book → Train (or Vet): a single session, or an approved program from a verified Pro. */
export default function BookPrograms() {
  const top = useTopPad();
  const p = useLocalSearchParams<{ service?: string; pet?: string }>();
  usePrograms(); useRecords(); usePros();
  const kind = p.service === 'vet' ? 'vet' : 'train';
  const list = programsFor(kind);
  const pet = p.pet ?? '';
  return (
    <View style={s.root}>
      <ScrollView contentContainerStyle={{ paddingTop: top, paddingHorizontal: 20, paddingBottom: 40, gap: 14 }} showsVerticalScrollIndicator={false}>
        <BackButton fallback="/book" />
        <ServiceHeader service={kind} title={kind === 'vet' ? 'Vet' : 'Train'} step="Step 1 of 3 · Choose a single visit or a program" />
        <Button label={kind === 'vet' ? 'One vet visit' : 'One training session'} variant="dark" height={52} fontSize={16} onPress={() => go(`/book/slot?service=${kind === 'vet' ? 'vet' : 'train'}&pet=${pet}`)} />
        <Text accessibilityRole="header" style={s.h}>Programs</Text>
        {list.length === 0 ? <Text style={s.line}>No programs are open for booking yet.</Text> : null}
        {list.map((g) => (
          <Pressable key={g.id} accessibilityRole="button" accessibilityLabel={`${g.name}, ${g.sessions} sessions, ${usd(g.price)} demo price. Choose a start time`} onPress={() => go(`/book/slot?service=${kind}&pet=${pet}&program=${g.id}`)} style={[s.card, { backgroundColor: serviceColor(kind).tint, borderLeftWidth: 6, borderLeftColor: serviceColor(kind).fill }]}>
            <View style={s.row}>
              <Text style={s.name}>{g.name} · {g.sessions} sessions</Text>
              <Badge small label={`${usd(g.price)} · demo`} custom={{ bg: colors.card, ink: serviceColor(kind).ink }} />
            </View>
            <Text style={s.line}>{g.audience} · about {usd(Math.round(perSession(g)))} a session</Text>
            <Text style={s.goals}>{g.goals.join(' · ')}</Text>
            <ProChip staffId={g.proId} />
          </Pressable>
        ))}
        {kind === 'vet' ? <Text style={s.small}>{VET_NOTE}</Text> : null}
        <Text style={s.small}>Every program is reviewed by Operations before it appears here. Prices are demo prices.</Text>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.cream },
  step: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.text3 },
  h: { fontFamily: fonts.heading, fontSize: 18, color: colors.charcoal },
  card: { backgroundColor: colors.card, borderRadius: radius.xl, padding: 14, gap: 8, borderBottomWidth: 4, borderBottomColor: colors.lip },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  name: { flex: 1, fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.charcoal },
  line: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.text2 },
  goals: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 },
  small: { fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 18, color: colors.text3 },
});
