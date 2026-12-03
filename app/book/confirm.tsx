import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { BackButton } from '../../src/components/BackButton';
import { Button } from '../../src/components/Button';
import { ProChip } from '../../src/components/ProChip';
import { Text } from '../../src/components/ScaledText';
import { BookTile, bookVisit, quoteBooking, serviceForTile, slotsFor, usd } from '../../src/data/booking';
import { bookProgram, perSession, programById, sessionSlots } from '../../src/data/programs';
import { directoryFor } from '../../src/data/households';
import { planStore } from '../../src/data/planStore';
import { serviceName } from '../../src/data/schedule';
import { useCan, useHouseholdId } from '../../src/data/session';
import { openAskOwner } from '../../src/data/ui';
import { VET_NOTE } from '../../src/data/servicesContent';
import { replace, useTopPad } from '../../src/nav';
import { colors, fonts, radius, type } from '../../src/theme';

/** Book, step 3 of 3: confirm. Says whether it uses an included visit or shows the add-on price. Payment stays pending. */
export default function BookConfirm() {
  const top = useTopPad();
  const hh = useHouseholdId();
  const canBook = useCan('visits.manage');
  const p = useLocalSearchParams<{ service?: string; pet?: string; slot?: string; program?: string }>();
  const program = programById(p.program);
  const dir = directoryFor(hh);
  const pet = dir?.pets.find((x) => x.id === p.pet);
  const service = pet ? serviceForTile((p.service as BookTile) ?? 'groom', pet.species) : null;
  const slot = service && dir ? slotsFor(service, dir.zip, undefined, undefined, program?.proId).find((x) => x.id === p.slot) : undefined;
  if (!pet || !service || !slot || !dir) {
    return (
      <View style={[s.root, { paddingTop: top, paddingHorizontal: 20, gap: 14 }]}>
        <BackButton fallback="/book" />
        <Text style={s.line}>That time is no longer free. Pick another one.</Text>
        <Button label="Choose another time" variant="dark" onPress={() => replace(`/book/slot?service=${p.service}&pet=${p.pet}`)} />
      </View>
    );
  }
  const counts = { dogs: dir.pets.filter((x) => x.species === 'dog').length, cats: dir.pets.filter((x) => x.species === 'cat').length };
  const quote = quoteBooking(planStore.get(), service, hh, counts);
  const confirm = () => {
    if (!canBook) return openAskOwner('book a visit');
    const v = program ? bookProgram({ household: hh, petId: pet.id, program, first: slot })[0] : bookVisit({ household: hh, petId: pet.id, service, slot, quote });
    replace(`/book/done?id=${v.id}`);
  };
  return (
    <View style={s.root}>
      <ScrollView contentContainerStyle={{ paddingTop: top, paddingHorizontal: 20, paddingBottom: 40, gap: 14 }} showsVerticalScrollIndicator={false}>
        <BackButton fallback="/book" />
        <View style={{ gap: 4 }}>
          <Text accessibilityRole="header" style={[type.h1, { fontSize: 26 }]}>Confirm</Text>
          <Text style={s.step}>Step 3 of 3</Text>
        </View>
        <View style={s.card}>
          <Text style={s.title}>{serviceName(service)} · {pet.name}</Text>
          <Text style={s.line}>{slot.dayLabel} · {slot.label}</Text>
          <Text style={s.line}>{dir.address}</Text>
          <ProChip staffId={slot.proId} />
          {service === 'vet' ? <Text style={s.small}>{VET_NOTE}</Text> : null}
        </View>
        {program ? (
          <View style={s.card}>
            <Text style={s.title}>{program.name} · {program.sessions} sessions</Text>
            {sessionSlots(program, slot).map((x, i) => <Text key={x.id} style={s.line}>Session {i + 1} · {x.dayLabel} · {x.label}</Text>)}
          </View>
        ) : null}
        <View style={[s.card, { backgroundColor: quote.uses === 'included' || program ? colors.leafTint : colors.sunnyTint }]}>
          <Text accessibilityRole="header" style={s.price}>{program ? `Program: ${usd(program.price)} · demo (${usd(Math.round(perSession(program)))} a session)` : quote.line}</Text>
          <Text style={s.small}>Payment pending. Nothing is charged in this demo.</Text>
        </View>
        <Button label={program ? `Request all ${program.sessions} sessions` : "Request this booking"} variant="primary" onPress={confirm} />
        {!canBook ? <Text style={s.small}>Only the account owner can book. Tapping asks them.</Text> : null}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.cream },
  step: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.text3 },
  card: { backgroundColor: colors.card, borderRadius: radius.xl, padding: 16, gap: 8 },
  title: { fontFamily: fonts.heading, fontSize: 20, color: colors.charcoal },
  line: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.text2 },
  price: { fontFamily: fonts.heading, fontSize: 18, color: colors.charcoal },
  small: { fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 18, color: colors.text3 },
});
