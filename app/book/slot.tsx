import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { AnimatedPressable as Pressable } from '../../src/components/motion/AnimatedPressable';
import { BackButton } from '../../src/components/BackButton';
import { Chip } from '../../src/components/Chip';
import { ProChip } from '../../src/components/ProChip';
import { Text } from '../../src/components/ScaledText';
import { BookTile, serviceForTile, slotsFor } from '../../src/data/booking';
import { programById } from '../../src/data/programs';
import { directoryFor } from '../../src/data/households';
import { useRecords } from '../../src/data/petRecords';
import { usePros } from '../../src/data/pros';
import { serviceName, useSchedule } from '../../src/data/schedule';
import { useHouseholdId } from '../../src/data/session';
import { go, useTopPad } from '../../src/nav';
import { colors, fonts, radius, type } from '../../src/theme';

/** Book, step 2 of 3: a time slot. Every slot shows one available verified Pro. */
export default function BookSlot() {
  const top = useTopPad();
  const hh = useHouseholdId();
  const p = useLocalSearchParams<{ service?: string; pet?: string; program?: string }>();
  useSchedule(); useRecords(); usePros();
  const dir = directoryFor(hh);
  const pet = dir?.pets.find((x) => x.id === p.pet) ?? dir?.pets[0];
  const service = pet ? serviceForTile((p.service as BookTile) ?? 'groom', pet.species) : null;
  const program = programById(p.program);
  const slots = useMemo(() => (service && dir ? slotsFor(service, dir.zip, undefined, undefined, program?.proId) : []), [service, dir, program]);
  const days = [...new Map(slots.map((x) => [x.iso, x.dayLabel])).entries()];
  const [day, setDay] = useState(days[0]?.[0]);
  const shown = slots.filter((x) => x.iso === (day ?? days[0]?.[0]));
  return (
    <View style={s.root}>
      <ScrollView contentContainerStyle={{ paddingTop: top, paddingHorizontal: 20, paddingBottom: 40, gap: 14 }} showsVerticalScrollIndicator={false}>
        <BackButton fallback="/book" />
        <View style={{ gap: 4 }}>
          <Text accessibilityRole="header" style={[type.h1, { fontSize: 26 }]}>{program ? program.name : service ? serviceName(service) : 'Book'}{pet ? ` · ${pet.name}` : ''}</Text>
          <Text style={s.step}>Step 2 of 3 · {program ? `Pick the first of ${program.sessions} weekly sessions` : 'Choose a time'}</Text>
        </View>
        {days.length === 0 ? <Text style={s.empty}>No verified Pro is free in {dir?.zip ?? 'your area'} this week. Message us and we will find a time.</Text> : (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {days.map(([iso, label]) => <Chip key={iso} label={label} selected={(day ?? days[0][0]) === iso} onPress={() => setDay(iso)} />)}
            </ScrollView>
            <View style={{ gap: 10 }}>
              {shown.map((sl) => (
                <View key={sl.id} style={s.slot}>
                  <Pressable accessibilityRole="button" accessibilityLabel={`${sl.dayLabel}, ${sl.label}. Choose this time`} onPress={() => go(`/book/confirm?service=${p.service}&pet=${pet?.id}&slot=${sl.id}${p.program ? `&program=${p.program}` : ''}`)} style={s.time}>
                    <Text style={s.timeText}>{sl.label}</Text>
                    <Text style={s.pick}>Choose</Text>
                  </Pressable>
                  <View style={{ flex: 1 }}><ProChip staffId={sl.proId} /></View>
                </View>
              ))}
            </View>
          </>
        )}
        <Text style={s.note}>Times and Pros are demo data. Every Pro shown has passed ID, background, license or certificate, insurance and skills checks (demo verification).</Text>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.cream },
  step: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.text3 },
  empty: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.text2 },
  slot: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.card, borderRadius: radius.lg, padding: 10 },
  time: { width: 92, minHeight: 56, borderRadius: radius.md, backgroundColor: colors.coralFill, alignItems: 'center', justifyContent: 'center' },
  timeText: { fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.onFill },
  pick: { fontFamily: fonts.bodyBold, fontSize: 12, color: colors.onFill },
  note: { fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 18, color: colors.text3 },
});
