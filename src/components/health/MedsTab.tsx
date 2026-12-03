import React, { useState } from 'react';
import { View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { Button } from '../Button';
import { CheckIcon } from '../Icons';
import { Card, H, Note, Row, StatusBadge, Strong, Sub } from './kit';
import { announce } from '../../a11y';
import { Medication, doseGivenToday, fmtDate, medsOf, statusOf, useRecords } from '../../data/petRecords';
import { entrySource, logMedicine, medEntryToday, useEntries } from '../../data/careLog';
import { useReduceMotion } from '../../theme/useReduceMotion';
import { colors } from '../../theme';
import { Chip } from '../Chip';
import { go } from '../../nav';

/** Meds: schedule, Mark given with a small tick, dose history and the refill reminder. */
export function MedsTab({ petId, petName }: { petId: string; petName: string }) {
  useRecords();
  const reduce = useReduceMotion();
  const [fresh, setFresh] = useState<string | null>(null);
  const [openLog, setOpenLog] = useState<string | null>(null);
  useEntries(petId);
  const meds = medsOf(petId);
  const give = (m: Medication) => {
    if (logMedicine(m.id, petId)) { setFresh(m.id); announce(`${m.name} marked as given`); setTimeout(() => setFresh(null), 1400); }
  };
  return (
    <View style={{ gap: 14 }}>
      {meds.length === 0 ? <Card><Sub>No medicines for {petName}. Your vet adds them here.</Sub></Card> : null}
      {meds.map((m) => {
        const given = doseGivenToday(m);
        const refill = statusOf(m.refillOn);
        return (
          <Card key={m.id}>
            <Row>
              <View style={{ flex: 1, gap: 2 }}>
                <Strong>{m.name}</Strong>
                <Sub>{m.dose} · {m.schedule}</Sub>
              </View>
              {fresh === m.id ? <Animated.View entering={reduce ? undefined : ZoomIn.springify()} style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: colors.leaf, alignItems: 'center', justifyContent: 'center' }}><CheckIcon size={18} color={colors.onFill} strokeWidth={3} /></Animated.View> : null}
            </Row>
            <Row style={{ flexWrap: 'wrap', gap: 8 }}>
              <StatusBadge status={refill} label={refill === 'ok' ? `Refill ${fmtDate(m.refillOn)}` : `Refill by ${fmtDate(m.refillOn)}`} small />
              <Note>Set by your vet</Note>
            </Row>
            <Button label={given ? 'Given today' : 'Mark given'} variant={given ? 'green' : 'outline'} height={48} fontSize={15} disabled={given} onPress={() => give(m)} />
            {medEntryToday(petId, m.id) ? <Sub>{entrySource(medEntryToday(petId, m.id)!)}</Sub> : null}
            <Chip label={openLog === m.id ? 'Hide dose history' : `Dose history (${m.log.length})`} onPress={() => setOpenLog(openLog === m.id ? null : m.id)} />
            {openLog === m.id ? <View style={{ gap: 4 }}>{[...m.log].reverse().map((d) => <Sub key={d}>{fmtDate(d)} · given</Sub>)}{m.log.length === 0 ? <Sub>No doses logged yet.</Sub> : null}</View> : null}
          </Card>
        );
      })}
      <Card tone="sage">
        <H>Questions about a medicine?</H>
        <Sub>Doses and schedules come from your vet. Message the care team or contact your vet.</Sub>
        <Button label="Message the care team" variant="outline" height={48} fontSize={15} onPress={() => go('/chat')} />
      </Card>
    </View>
  );
}
