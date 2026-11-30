import React, { useState } from 'react';
import { TextInput, View } from 'react-native';
import { AnimatedPressable as Pressable } from '../../../src/components/motion/AnimatedPressable';
import { useLocalSearchParams } from 'expo-router';
import { BackButton } from '../../../src/components/BackButton';
import { Button } from '../../../src/components/Button';
import { StaffDetail, detailStyles } from '../../../src/components/pro/StaffDetail';
import { Text } from '../../../src/components/ScaledText';
import { addVaccine, addVetNote, momentsStore } from '../../../src/data/moments';
import { directoryFor } from '../../../src/data/households';
import { getVisit } from '../../../src/data/schedule';
import { VACCINE_OPTIONS, VET_VISITS } from '../../../src/data/proContent';
import { VET_NOTE } from '../../../src/data/servicesContent';
import { useCan } from '../../../src/data/session';
import { useTopPad } from '../../../src/nav';
import { colors, fonts, type } from '../../../src/theme';

/** Independent licensed vet: add visit notes and a vaccine record (given today) to the pet. */
export default function VetVisitScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const sv = getVisit(String(id));
  const vd = VET_VISITS.find((v) => v.id === String(id));
  const visit = sv ? { id: sv.id, time: sv.time, who: sv.who, image: directoryFor(sv.household)?.pets.find((p) => p.id === sv.petId)?.image, petId: sv.petId && ['bella', 'pepper'].includes(sv.petId) ? sv.petId : undefined, petName: sv.who.split(' · ')[0], reason: vd?.reason ?? 'Home vet visit' } : undefined;
  const top = useTopPad();
  const canNote = useCan('vet.notes');
  const canVaccine = useCan('vaccine.add');
  const [note, setNote] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [vaccine, setVaccine] = useState(VACCINE_OPTIONS[0]);
  const store = momentsStore.use();

  if (!visit) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.surface, paddingTop: top, paddingHorizontal: 20, gap: 12 }}>
        <BackButton fallback="/pro" />
        <Text accessibilityRole="header" style={type.h1}>Visit not found</Text>
      </View>
    );
  }
  const petId = visit.petId;
  const given = petId ? store.vaccines.filter((v) => v.petId === petId) : [];
  const notes = petId ? store.vetNotes.filter((n) => n.petId === petId) : [];

  return (
    <StaffDetail title="Home vet visit" who={visit.who} image={visit.image} meta={`${visit.time} · ${visit.reason}`}>
      <View style={[detailStyles.box, { backgroundColor: colors.sageLight }]} accessibilityRole="text">
        <Text style={{ fontFamily: fonts.bodyBold, fontSize: 13, lineHeight: 19, color: colors.sageDark }}>{VET_NOTE}</Text>
      </View>

      <View style={detailStyles.box}>
        <Text style={detailStyles.h}>Visit notes</Text>
        <TextInput accessibilityLabel="Visit notes" multiline value={note} onChangeText={setNote} placeholder={`Exam notes for ${visit.petName}`} placeholderTextColor="#8A858C" style={detailStyles.input} />
        <Button label="Save visit notes" variant="dark" height={48} fontSize={14} disabled={!canNote || !petId || !note.trim()} onPress={() => { if (petId) { addVetNote(petId, note); setNote(''); setMsg('Visit notes saved to the health wallet'); } }} />
        {notes.map((n) => <Text key={n.id} style={detailStyles.muted}>{n.time} · {n.text}</Text>)}
      </View>

      <View style={detailStyles.box}>
        <Text style={detailStyles.h}>Add a vaccine record</Text>
        <Text style={detailStyles.muted}>Recorded as given today and shown in the owner’s health wallet.</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }} accessibilityRole="radiogroup">
          {VACCINE_OPTIONS.map((v) => {
            const on = v === vaccine;
            return (
              <Pressable key={v} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={v} onPress={() => setVaccine(v)} style={{ minHeight: 44, minWidth: 44, paddingHorizontal: 16, borderRadius: 14, borderWidth: 1.5, borderColor: on ? colors.charcoal : colors.border, backgroundColor: on ? colors.inverse : colors.card, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: on ? '#fff' : colors.charcoal }}>{v}</Text>
              </Pressable>
            );
          })}
        </View>
        <Button label={`Add ${vaccine}, given today`} height={52} fontSize={15} disabled={!canVaccine || !petId} onPress={() => { if (petId) { addVaccine(petId, vaccine); setMsg(`${vaccine} added for ${visit.petName}. It now shows in the owner’s health wallet.`); } }} />
        {!petId ? <Text style={detailStyles.muted}>Only pets with a demo owner account are updated in this demo.</Text> : null}
        {given.map((g) => <Text key={g.id} style={detailStyles.muted}>{g.name} · given {g.given}</Text>)}
        {msg ? <View style={detailStyles.ok}><Text accessibilityLiveRegion="polite" style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.sageDark }}>{msg}</Text></View> : null}
      </View>
    </StaffDetail>
  );
}
