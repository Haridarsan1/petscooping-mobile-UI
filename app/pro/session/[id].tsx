import React, { useState } from 'react';
import { TextInput, View } from 'react-native';
import { AnimatedPressable as Pressable } from '../../../src/components/motion/AnimatedPressable';
import { useLocalSearchParams } from 'expo-router';
import { BackButton } from '../../../src/components/BackButton';
import { Button } from '../../../src/components/Button';
import { StaffDetail, detailStyles } from '../../../src/components/pro/StaffDetail';
import { Text } from '../../../src/components/ScaledText';
import { addTrainerNote, assignHomework, momentsStore } from '../../../src/data/moments';
import { directoryFor } from '../../../src/data/households';
import { getVisit } from '../../../src/data/schedule';
import { HOMEWORK_OPTIONS, TRAINER_SESSIONS } from '../../../src/data/proContent';
import { useCan } from '../../../src/data/session';
import { useTopPad } from '../../../src/nav';
import { colors, fonts, type } from '../../../src/theme';

/** Trainer: add notes for a session and assign a homework lesson to the owner. */
export default function TrainerSession() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const visit = getVisit(String(id));
  const detail = TRAINER_SESSIONS.find((s) => s.id === String(id));
  const session = visit ? { id: visit.id, who: visit.who, image: directoryFor(visit.household)?.pets.find((p) => p.id === visit.petId)?.image, time: visit.time, topic: detail?.topic ?? 'Training session', petName: visit.who.split(' · ')[0], household: (visit.household === 'rivera' || visit.household === 'lee' ? visit.household : undefined) as 'rivera' | 'lee' | undefined } : undefined;
  const top = useTopPad();
  const canNote = useCan('training.notes');
  const canAssign = useCan('homework.assign');
  const [note, setNote] = useState('');
  const [saved, setSaved] = useState<string | null>(null);
  const [pick, setPick] = useState(HOMEWORK_OPTIONS[1].slug);
  const [hwNote, setHwNote] = useState('');
  const [assigned, setAssigned] = useState<string | null>(null);
  const notes = momentsStore.use().trainerNotes.filter((n) => n.sessionId === id);

  if (!session) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.surface, paddingTop: top, paddingHorizontal: 20, gap: 12 }}>
        <BackButton fallback="/pro" />
        <Text accessibilityRole="header" style={type.h1}>Session not found</Text>
      </View>
    );
  }
  const hh = session.household;
  const opt = HOMEWORK_OPTIONS.find((o) => o.slug === pick)!;

  return (
    <StaffDetail title="Training session" who={session.who} image={session.image} meta={`${session.time} · ${session.topic}`}>
      <View style={detailStyles.box}>
        <Text style={detailStyles.h}>Session notes</Text>
        <TextInput accessibilityLabel="Session notes" multiline value={note} onChangeText={setNote} placeholder={`How did ${session.petName} do?`} placeholderTextColor={colors.placeholder} style={detailStyles.input} />
        <Button label="Save notes" variant="dark" height={48} fontSize={14} disabled={!canNote || !note.trim()} onPress={() => { addTrainerNote(session.id, note); setNote(''); setSaved('Notes saved'); }} />
        {saved ? <Text accessibilityLiveRegion="polite" style={{ fontFamily: fonts.bodyBold, fontSize: 13, color: colors.sageDark }}>{saved}</Text> : null}
        {notes.map((n) => (
          <Text key={n.id} style={detailStyles.muted}>{n.time} · {n.text}</Text>
        ))}
      </View>

      <View style={detailStyles.box}>
        <Text style={detailStyles.h}>Assign homework</Text>
        <Text style={detailStyles.muted}>The owner sees it in their Care hub as “Assigned by your trainer”.</Text>
        <View style={{ gap: 8 }} accessibilityRole="radiogroup">
          {HOMEWORK_OPTIONS.map((o) => {
            const on = o.slug === pick;
            return (
              <Pressable
                key={o.slug}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                accessibilityLabel={`${o.title}, ${o.meta}`}
                onPress={() => setPick(o.slug)}
                style={{ minHeight: 52, borderRadius: 14, borderWidth: 1.5, borderColor: on ? colors.charcoal : colors.border, backgroundColor: on ? colors.inverse : colors.card, paddingHorizontal: 14, justifyContent: 'center' }}
              >
                <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: on ? colors.onFill : colors.charcoal }}>{o.title}</Text>
                <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: on ? colors.textOnDark2 : colors.text3 }}>{o.meta}</Text>
              </Pressable>
            );
          })}
        </View>
        <TextInput accessibilityLabel="Note for the owner" value={hwNote} onChangeText={setHwNote} placeholder="Optional note for the owner" placeholderTextColor={colors.placeholder} style={[detailStyles.input, { minHeight: 52 }]} />
        <Button
          label={hh ? `Assign “${opt.title}”` : 'Owner is not a demo account'}
          height={52}
          fontSize={15}
          disabled={!canAssign || !hh}
          onPress={() => { if (hh) { assignHomework(hh, opt.slug, opt.title, hwNote); setAssigned(`Assigned “${opt.title}”. It now shows in the owner’s Care hub.`); setHwNote(''); } }}
        />
        {!hh ? <Text style={detailStyles.muted}>Only households with a demo account receive homework in this demo.</Text> : null}
        {assigned ? <View style={detailStyles.ok}><Text accessibilityLiveRegion="polite" style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.sageDark }}>{assigned}</Text></View> : null}
      </View>
    </StaffDetail>
  );
}
