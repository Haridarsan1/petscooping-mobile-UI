import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { BackButton } from '../../src/components/BackButton';
import { Badge } from '../../src/components/Badge';
import { Button } from '../../src/components/Button';
import { VerifiedBadge } from '../../src/components/CareTeamSheet';
import { JuicyBar } from '../../src/components/motion/JuicyBar';
import { Text } from '../../src/components/ScaledText';
import { BottomSheet } from '../../src/components/BottomSheet';
import { Card, Field, H, Note, Row, Strong, Sub } from '../../src/components/health/kit';
import { addClip, clipsOf, goalsOf, milestonesOf, progressOf, useTraining } from '../../src/data/trainingPlans';
import { HOUSEHOLD_PETS } from '../../src/data/accounts';
import { useHouseholdId } from '../../src/data/session';
import { pushToast } from '../../src/data/ui';
import { go, useTopPad } from '../../src/nav';
import { colors, fonts, type } from '../../src/theme';

/** Owner view of the dog's training plan: goals, milestones, practice clips with timestamped trainer feedback. */
export default function TrainingPlan() {
  const top = useTopPad();
  const hh = useHouseholdId();
  useTraining();
  const petId = HOUSEHOLD_PETS[hh].find((p) => milestonesOf(p).length > 0) ?? HOUSEHOLD_PETS[hh][0];
  const name = petId.charAt(0).toUpperCase() + petId.slice(1);
  const [sheet, setSheet] = useState(false);
  const [title, setTitle] = useState('');
  const ms = milestonesOf(petId);
  const clips = clipsOf(petId);
  return (
    <View style={s.root}>
      <ScrollView contentContainerStyle={{ paddingTop: top, paddingHorizontal: 20, paddingBottom: 40, gap: 14 }} showsVerticalScrollIndicator={false}>
        <Row><BackButton label="Back to Pets" fallback="/pets" /><Text accessibilityRole="header" style={[type.h1, { flex: 1, fontSize: 26 }]}>{name}’s training</Text></Row>
        <VerifiedBadge staffId="trainer-t01" small={false} />
        {ms.length === 0 ? <Card><Sub>No training plan yet. Ask your trainer.</Sub><Button label="Message the care team" variant="outline" height={48} fontSize={15} onPress={() => go('/chat')} /></Card> : null}
        <Card>
          <H>Goals</H>
          {goalsOf(petId).map((g) => <Sub key={g}>• {g}</Sub>)}
        </Card>
        <Card>
          <H>Milestones</H>
          {ms.map((m) => (
            <View key={m.id} style={{ gap: 4 }}>
              <Row><Strong style={{ flex: 1, fontSize: 15 }}>{m.title}</Strong>{m.graduated ? <Badge small tone="sunny" label="Graduated" /> : <Sub>{m.done}/{m.steps}</Sub>}</Row>
              <JuicyBar value={progressOf(m)} color={m.graduated ? colors.sunny : colors.leaf} lip={m.graduated ? colors.sunnyLip : colors.leafLip} height={12} label={m.title} />
            </View>
          ))}
          <Note>Graduating a milestone adds a stamp to the passport.</Note>
        </Card>
        <Card>
          <H>Practice clips</H>
          <Sub>Share a short clip and your trainer leaves timestamped feedback. Demo clips only, no camera used.</Sub>
          <Button label="Share a practice clip" variant="dark" height={48} fontSize={15} onPress={() => setSheet(true)} />
          {clips.map((c) => (
            <View key={c.id} style={{ gap: 4, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 10 }}>
              <Row><View style={{ width: 52, height: 40, borderRadius: 10, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.text2 }}>{c.length}</Text></View><View style={{ flex: 1 }}><Strong style={{ fontSize: 15 }}>{c.title}</Strong><Note>{c.on} · demo clip</Note></View></Row>
              {c.comments.length === 0 ? <Note>Waiting for feedback.</Note> : c.comments.map((cm) => <Row key={cm.id} style={{ alignItems: 'flex-start', gap: 8 }}><Badge small tone="purple" label={cm.at} /><Sub style={{ flex: 1 }}>{cm.text}</Sub></Row>)}
            </View>
          ))}
        </Card>
        <Button label="Message the care team" variant="outline" height={48} fontSize={15} onPress={() => go('/chat')} />
      </ScrollView>
      <BottomSheet visible={sheet} onClose={() => setSheet(false)} title="Share a practice clip">
        <Field label="What did you practice?" value={title} onChangeText={setTitle} placeholder="Sit practice, evening" />
        <Note>Demo: a placeholder clip is created, no video is recorded or uploaded.</Note>
        <Button label="Share with the trainer" height={52} fontSize={16} disabled={!title.trim()} onPress={() => { addClip(petId, title); setTitle(''); setSheet(false); pushToast('Clip shared (demo)'); }} />
      </BottomSheet>
    </View>
  );
}
const s = StyleSheet.create({ root: { flex: 1, backgroundColor: colors.cream } });
