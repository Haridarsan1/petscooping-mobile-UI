import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { BackButton } from '../../../src/components/BackButton';
import { Badge } from '../../../src/components/Badge';
import { Button } from '../../../src/components/Button';
import { Text } from '../../../src/components/ScaledText';
import { Card, DOC_LABEL, DocIcon, Field, H, Note, Row, StatusBadge, Strong, Sub } from '../../../src/components/health/kit';
import { AddMedSheet, FollowUpSheet, HealthyRangeSheet, RecordVaccineSheet, RequestRecordsSheet, WeightBcsSheet } from '../../../src/components/pro/vet/VetSheets';
import { DEMO_CERT, answerQuestion, bcsOf, docsOf, fmtDate, followUpsOf, medsOf, petName, profileOf, questionsOf, receiveRecords, requestsOf, symptomsOf, useRecords, vaccineStatus, vaccinesOf, weightsOf } from '../../../src/data/petRecords';
import { can } from '../../../src/data/permissions';
import { isAssigned } from '../../../src/data/vetPatients';
import { useAccount } from '../../../src/data/session';
import { staffLabel } from '../../../src/data/staff';
import { eventsForPet } from '../../../src/data/timeline';
import { useTopPad } from '../../../src/nav';
import { colors, type } from '../../../src/theme';
import { useTourTarget } from '../../../src/components/demo/useTourTarget';

type SheetKey = 'vaccine' | 'weight' | 'range' | 'med' | 'task' | 'records' | null;

/** Vet patient chart (assigned pets only): details, history, vaccines, meds, weight and BCS, symptoms, documents and owner questions. */
export default function PatientChart() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const petId = String(id);
  const top = useTopPad();
  const me = useAccount();
  useRecords();
  const tourVax = useTourTarget('record-vaccine');
  const [sheet, setSheet] = useState<SheetKey>(null);
  const [reply, setReply] = useState<Record<string, string>>({});
  const name = petName(petId);
  const allowed = can(me, 'vet.chart') && isAssigned(me?.id ?? '', petId);
  if (!allowed) {
    return (
      <View style={[s.root, { paddingTop: top, paddingHorizontal: 20, gap: 12 }]}>
        <BackButton fallback="/pro/patients" />
        <Text accessibilityRole="header" style={type.h1}>Not your patient</Text>
        <Sub>You can open charts for pets on your own visits.</Sub>
      </View>
    );
  }
  const p = profileOf(petId)!;
  const w = weightsOf(petId);
  const open = questionsOf(petId).filter((q) => !q.answer);
  const close = () => setSheet(null);
  return (
    <View style={s.root}>
      <ScrollView contentContainerStyle={{ paddingTop: top, paddingHorizontal: 16, paddingBottom: 40, gap: 12 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <Row><BackButton label="Back to patients" fallback="/pro/patients" /><Text accessibilityRole="header" style={[type.h1, { fontSize: 24, flex: 1 }]}>{name}’s chart</Text></Row>
        <Card>
          <H>Details</H>
          <Sub>Microchip {p.microchip} · {p.neuter}</Sub>
          <Sub>Diet: {p.diet}</Sub>
          <Sub>Allergies: {p.allergies.join(', ')}</Sub>
          <Sub>Insurance: {p.insurance ? `${p.insurance.provider} · ${p.insurance.policy}` : 'None'}</Sub>
          <Note>Demo record. Independent licensed vets provide clinical care.</Note>
        </Card>

        <Card tone="sky">
          <H>Actions</H>
          <View {...(tourVax as object)}><Button label="Record a vaccine" variant="dark" height={48} fontSize={15} onPress={() => setSheet('vaccine')} /></View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Button label="Weight and BCS" variant="outline" flex height={48} fontSize={14} onPress={() => setSheet('weight')} />
            <Button label="Healthy range" variant="outline" flex height={48} fontSize={14} onPress={() => setSheet('range')} />
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Button label="Add medication" variant="outline" flex height={48} fontSize={14} onPress={() => setSheet('med')} />
            <Button label="Follow-up" variant="outline" flex height={48} fontSize={14} onPress={() => setSheet('task')} />
          </View>
          <Button label="Request records" variant="outline" height={48} fontSize={14} onPress={() => setSheet('records')} />
        </Card>

        {open.length ? (
          <Card tone="gold">
            <H>Owner questions</H>
            {open.map((q) => (
              <View key={q.id} style={{ gap: 6 }}>
                <Strong style={{ fontSize: 15 }}>{q.text}</Strong>
                <Field label="Your reply" multiline value={reply[q.id] ?? ''} onChangeText={(t) => setReply({ ...reply, [q.id]: t })} />
                <Button label="Send reply" height={48} fontSize={15} disabled={!(reply[q.id] ?? '').trim()} onPress={() => { answerQuestion(q.id, reply[q.id]); setReply({ ...reply, [q.id]: '' }); }} />
              </View>
            ))}
          </Card>
        ) : null}

        <Card>
          <H>Vaccines</H>
          {vaccinesOf(petId).map((v) => <Row key={v.id}><View style={{ flex: 1 }}><Strong style={{ fontSize: 15 }}>{v.name}</Strong><Note>{v.givenOn ? `Given ${fmtDate(v.givenOn)} · lot ${v.lot} · by ${staffLabel(v.givenBy ?? '')}` : `Scheduled ${fmtDate(v.nextDue)}`}</Note></View><StatusBadge small status={vaccineStatus(v)} /></Row>)}
        </Card>
        <Card>
          <H>Medications</H>
          {medsOf(petId).length === 0 ? <Sub>None.</Sub> : medsOf(petId).map((m) => <View key={m.id}><Strong style={{ fontSize: 15 }}>{m.name}</Strong><Note>{m.dose} · {m.schedule} · refill {fmtDate(m.refillOn)} · {m.log.length} doses logged</Note></View>)}
        </Card>
        <Card>
          <H>Weight and body condition</H>
          {w.map((x) => <Sub key={x.id}>{fmtDate(x.on)} · {x.lbs} lbs</Sub>)}
          <Sub>Healthy range: {p.healthyRange ? `${p.healthyRange.min}–${p.healthyRange.max} lbs (set by ${staffLabel(p.healthyRange.setBy)})` : 'not set'}</Sub>
          {bcsOf(petId).map((b) => <Sub key={b.id}>BCS {b.score}/9 · {fmtDate(b.on)}</Sub>)}
        </Card>
        <Card>
          <H>Owner symptom log</H>
          {symptomsOf(petId).length === 0 ? <Sub>Nothing logged.</Sub> : symptomsOf(petId).map((e) => <View key={e.id} style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}><View style={{ flex: 1 }}><Sub>{fmtDate(e.on)} · {e.kinds.join(', ') || 'Note'}{e.note ? `: ${e.note}` : ''}</Sub></View>{e.flagged ? <Badge small tone="coral" label="Flagged" /> : null}</View>)}
        </Card>
        <Card>
          <H>Follow-ups and requests</H>
          {followUpsOf(petId).map((f) => <Sub key={f.id}>• {f.text} · due {fmtDate(f.due)}</Sub>)}
          {requestsOf(petId).map((r) => <Row key={r.id}><Sub style={{ flex: 1 }}>Records from {r.clinic}</Sub><Badge small tone={r.status === 'Received' ? 'sage' : 'gold'} label={r.status} />{r.status === 'Requested' ? <Button label="Mark received" variant="outline" height={44} fontSize={13} onPress={() => receiveRecords(r.id)} /> : null}</Row>)}
          {followUpsOf(petId).length + requestsOf(petId).length === 0 ? <Sub>None yet.</Sub> : null}
        </Card>
        <Card>
          <H>Documents</H>
          {docsOf(petId).map((d) => <Row key={d.id}><DocIcon type={d.type} size={36} /><View style={{ flex: 1 }}><Strong style={{ fontSize: 15 }}>{d.title}</Strong><Note>{DOC_LABEL[d.type]} · {staffLabel(d.addedBy)}{d.type === 'vaccine' ? ` · ${DEMO_CERT}` : ''}</Note></View></Row>)}
        </Card>
        <Card>
          <H>History</H>
          {eventsForPet(petId).slice(0, 6).map((e) => <Sub key={e.id}>{e.at} · {e.text}</Sub>)}
          {eventsForPet(petId).length === 0 ? <Sub>Events appear here as the care team works.</Sub> : null}
        </Card>
      </ScrollView>
      <RecordVaccineSheet petId={petId} petName={name} visible={sheet === 'vaccine'} onClose={close} />
      <WeightBcsSheet petId={petId} petName={name} visible={sheet === 'weight'} onClose={close} />
      <HealthyRangeSheet petId={petId} petName={name} visible={sheet === 'range'} onClose={close} />
      <AddMedSheet petId={petId} petName={name} visible={sheet === 'med'} onClose={close} />
      <FollowUpSheet petId={petId} petName={name} visible={sheet === 'task'} onClose={close} />
      <RequestRecordsSheet petId={petId} petName={name} visible={sheet === 'records'} onClose={close} />
    </View>
  );
}
const s = StyleSheet.create({ root: { flex: 1, backgroundColor: colors.surface } });
