import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { BackButton } from '../../../src/components/BackButton';
import { Badge } from '../../../src/components/Badge';
import { Button } from '../../../src/components/Button';
import { JuicyBar } from '../../../src/components/motion/JuicyBar';
import { Text } from '../../../src/components/ScaledText';
import { Card, Field, H, Note, Row, Strong, Sub } from '../../../src/components/health/kit';
import { HOUSEHOLD_PETS } from '../../../src/data/accounts';
import { householdOfPet, petName } from '../../../src/data/petRecords';
import { advanceMilestone, addClipComment, clipsOf, goalsOf, graduateMilestone, milestonesOf, progressOf, useTraining } from '../../../src/data/trainingPlans';
import { assignHomework } from '../../../src/data/moments';
import { useCan } from '../../../src/data/session';
import { pushToast } from '../../../src/data/ui';
import { useTopPad } from '../../../src/nav';
import { colors, type } from '../../../src/theme';

/** Trainer: one dog's plan: goals, milestones (advance, graduate), clips with timestamped feedback, homework. */
export default function TrainingPlanScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const petId = String(id);
  const top = useTopPad();
  const canPlan = useCan('training.plan');
  const canHw = useCan('homework.assign');
  useTraining();
  const [at, setAt] = useState<Record<string, string>>({});
  const [txt, setTxt] = useState<Record<string, string>>({});
  const h = householdOfPet(petId);
  const known = !!h && HOUSEHOLD_PETS[h].includes(petId) && milestonesOf(petId).length > 0;
  if (!known) return <View style={[s.root, { paddingTop: top, padding: 20 }]}><BackButton fallback="/pro/training" /><Text style={type.h1}>No plan found</Text></View>;
  const name = petName(petId);
  return (
    <View style={s.root}>
      <ScrollView contentContainerStyle={{ paddingTop: top, paddingHorizontal: 16, paddingBottom: 40, gap: 12 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <Row><BackButton label="Back" fallback="/pro/training" /><Text accessibilityRole="header" style={[type.h1, { fontSize: 24, flex: 1 }]}>{name}’s plan</Text></Row>
        <Card><H>Goals</H>{goalsOf(petId).map((g) => <Sub key={g}>• {g}</Sub>)}</Card>
        <Card>
          <H>Milestones</H>
          {milestonesOf(petId).map((m) => (
            <View key={m.id} style={{ gap: 6 }}>
              <Row><Strong style={{ flex: 1, fontSize: 15 }}>{m.title}</Strong>{m.graduated ? <Badge small tone="sunny" label="Graduated" /> : <Sub>{m.done}/{m.steps}</Sub>}</Row>
              <JuicyBar value={progressOf(m)} color={m.graduated ? colors.sunny : colors.leaf} lip={m.graduated ? colors.sunnyLip : colors.leafLip} height={12} label={m.title} />
              {!m.graduated ? (
                <Row style={{ gap: 8 }}>
                  <Button label="Log a step" variant="outline" flex height={44} fontSize={14} disabled={!canPlan || m.done >= m.steps} onPress={() => advanceMilestone(m.id)} />
                  <Button label="Graduate" variant="dark" flex height={44} fontSize={14} disabled={!canPlan || m.done < m.steps} onPress={() => { if (graduateMilestone(m.id)) pushToast(`${name} graduated: ${m.title}`); }} />
                </Row>
              ) : null}
            </View>
          ))}
          <Note>Graduating puts a stamp on the owner’s passport. All steps must be done first.</Note>
        </Card>
        <Card>
          <H>Practice clips from the owner</H>
          {clipsOf(petId).length === 0 ? <Sub>No clips shared yet.</Sub> : clipsOf(petId).map((c) => (
            <View key={c.id} style={{ gap: 6, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 8 }}>
              <Strong style={{ fontSize: 15 }}>{c.title} · {c.length}</Strong>
              {c.comments.map((cm) => <Row key={cm.id} style={{ alignItems: 'flex-start', gap: 8 }}><Badge small tone="purple" label={cm.at} /><Sub style={{ flex: 1 }}>{cm.text}</Sub></Row>)}
              <Row style={{ gap: 8, alignItems: 'flex-end' }}>
                <View style={{ width: 84 }}><Field label="At (m:ss)" value={at[c.id] ?? ''} onChangeText={(t) => setAt({ ...at, [c.id]: t })} placeholder="0:12" autoCapitalize="none" /></View>
                <View style={{ flex: 1 }}><Field label="Feedback" value={txt[c.id] ?? ''} onChangeText={(t) => setTxt({ ...txt, [c.id]: t })} /></View>
              </Row>
              <Button label="Add feedback" variant="outline" height={44} fontSize={14} disabled={!canPlan} onPress={() => { if (addClipComment(c.id, at[c.id] ?? '', txt[c.id] ?? '')) { setTxt({ ...txt, [c.id]: '' }); pushToast('Feedback sent'); } else pushToast('Add a time like 0:12 and a note'); }} />
            </View>
          ))}
        </Card>
        <Card>
          <H>Homework</H>
          <Sub>Assign a lesson from a session, or send “Stay” now.</Sub>
          <Button label="Assign “Stay”" variant="dark" height={48} fontSize={15} disabled={!canHw || !h} onPress={() => { if (h) { assignHomework(h, 'stay', 'Stay', `From ${name}’s plan`); pushToast('Homework assigned'); } }} />
        </Card>
      </ScrollView>
    </View>
  );
}
const s = StyleSheet.create({ root: { flex: 1, backgroundColor: colors.surface } });
