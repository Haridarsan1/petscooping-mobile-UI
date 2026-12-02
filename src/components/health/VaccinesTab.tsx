import React, { useState } from 'react';
import { View } from 'react-native';
import { BottomSheet } from '../BottomSheet';
import { Button } from '../Button';
import { AnimatedPressable as Pressable } from '../motion/AnimatedPressable';
import { Card, H, Note, Row, StatusBadge, Strong, Sub } from './kit';
import { ChevronRight } from '../Icons';
import { Text } from '../ScaledText';
import { DEMO_CERT, VaccineRec, docById, fmtDate, vaccineStatus, vaccinesOf, useRecords } from '../../data/petRecords';
import { staffLabel } from '../../data/staff';
import { openStaff } from '../../data/careTeamUi';
import { go } from '../../nav';
import { colors, fonts } from '../../theme';

/** Vaccines: core vs recommended, status chips, certificate preview and history. */
export function VaccinesTab({ petId, petName }: { petId: string; petName: string }) {
  useRecords();
  const [cert, setCert] = useState<VaccineRec | null>(null);
  const all = vaccinesOf(petId);
  const groups: [string, VaccineRec[]][] = [['Core vaccines', all.filter((v) => v.type === 'core')], ['Recommended', all.filter((v) => v.type === 'recommended')]];
  const history = all.filter((v) => v.givenOn).sort((a, b) => (b.givenOn ?? '').localeCompare(a.givenOn ?? ''));
  return (
    <View style={{ gap: 14 }}>
      {groups.map(([title, list]) => list.length ? (
        <Card key={title}>
          <H>{title}</H>
          {list.map((v) => {
            const st = vaccineStatus(v);
            return (
              <Pressable key={v.id} accessibilityRole="button" accessibilityLabel={`${v.name}. ${v.givenOn ? `Given ${fmtDate(v.givenOn)}` : `Due ${fmtDate(v.nextDue)}`}. Open certificate`} onPress={() => setCert(v)} style={{ minHeight: 60, justifyContent: 'center' }}>
                <Row>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Strong>{v.name}</Strong>
                    <Sub>{v.givenOn ? `Given ${fmtDate(v.givenOn)} · next ${fmtDate(v.nextDue)}` : `Scheduled · due ${fmtDate(v.nextDue)}`}</Sub>
                  </View>
                  <StatusBadge status={st} small />
                  <ChevronRight size={16} color={colors.text3} />
                </Row>
              </Pressable>
            );
          })}
        </Card>
      ) : null)}
      <Card>
        <H>History</H>
        {history.length === 0 ? <Sub>No vaccines recorded yet.</Sub> : history.map((v) => <Sub key={v.id}>{fmtDate(v.givenOn)} · {v.name} · {staffLabel(v.givenBy ?? '')}</Sub>)}
        <Note>Next due dates are set by your vet. Clinical records come from independent licensed vets.</Note>
      </Card>
      <Button label="Ask about a vaccine" variant="outline" height={48} fontSize={15} onPress={() => go('/chat')} />
      <CertificateSheet vaccine={cert} petName={petName} onClose={() => setCert(null)} />
    </View>
  );
}

/** Demo certificate preview. It always says "DEMO · not valid". */
export function CertificateSheet({ vaccine, petName, onClose }: { vaccine: VaccineRec | null; petName: string; onClose: () => void }) {
  const doc = docById(vaccine?.docId);
  return (
    <BottomSheet visible={!!vaccine} onClose={onClose} title={vaccine ? `${vaccine.name} certificate` : ''}>
      {vaccine ? (
        <View style={{ gap: 10 }}>
          <View style={{ borderRadius: 16, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.borderStrong, padding: 16, gap: 6, backgroundColor: colors.card }}>
            <Text style={{ fontFamily: fonts.headingBold, fontSize: 15, color: colors.coral, letterSpacing: 1 }}>{DEMO_CERT}</Text>
            <Strong>{petName} · {vaccine.name}</Strong>
            <Sub>{vaccine.givenOn ? `Given ${fmtDate(vaccine.givenOn)}` : `Scheduled ${fmtDate(vaccine.nextDue)}`}</Sub>
            {vaccine.givenOn ? <Sub>Product {vaccine.product} · lot {vaccine.lot}</Sub> : null}
            {vaccine.givenOn ? <Sub>Expires {fmtDate(vaccine.expiresOn)} · next due {fmtDate(vaccine.nextDue)}</Sub> : <Sub>Your vet sets the date and records the vaccine when it is given.</Sub>}
            <Sub>{vaccine.givenBy ? 'Given by an independent licensed vet' : 'Not given yet'}</Sub>
            {vaccine.givenBy ? <Pressable accessibilityRole="link" onPress={() => { onClose(); openStaff(vaccine.givenBy!); }} style={{ minHeight: 44, justifyContent: 'center' }}><Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.coral }}>View {staffLabel(vaccine.givenBy)}</Text></Pressable> : null}
          </View>
          <Note>{doc ? `File: ${doc.file}. ` : ''}Demo certificate, not a real record.</Note>
          <Button label="Close" variant="dark" height={48} fontSize={15} onPress={onClose} />
        </View>
      ) : null}
    </BottomSheet>
  );
}
