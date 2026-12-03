import { addIsoDays } from '../../../data/today';
import React, { useState } from 'react';
import { View } from 'react-native';
import { BottomSheet } from '../../BottomSheet';
import { Button } from '../../Button';
import { Chip } from '../../Chip';
import { Field, Note, Sub } from '../../health/kit';
import { VACCINE_OPTIONS } from '../../../data/proContent';
import { DEMO_CERT, TODAY_ISO, addFollowUp, addMedication, recordBcs, recordVaccine, recordWeight, requestRecordsFrom, setHealthyRange } from '../../../data/petRecords';
import { can } from '../../../data/permissions';
import { useAccount } from '../../../data/session';
import { pushToast } from '../../../data/ui';

const isoOk = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s.trim());
const plusYear = (iso: string) => `${Number(iso.slice(0, 4)) + 1}${iso.slice(4)}`;
const num = (s: string) => Number(s.replace(',', '.'));

type P = { petId: string; petName: string; visible: boolean; onClose: () => void };

/** Record a vaccine: product, lot, expiry and the next due date the vet sets. Makes a "DEMO · not valid" certificate. */
export function RecordVaccineSheet({ petId, petName, visible, onClose, initialName }: P & { initialName?: string }) {
  const me = useAccount();
  const [name, setName] = useState(initialName ?? 'Rabies');
  const [product, setProduct] = useState('');
  const [lot, setLot] = useState('DEMO-LOT-9001');
  const [expiry, setExpiry] = useState(plusYear(TODAY_ISO));
  const [due, setDue] = useState(plusYear(TODAY_ISO));
  const ok = can(me, 'vaccine.add') && isoOk(expiry) && isoOk(due) && /^DEMO-/.test(lot.trim());
  return (
    <BottomSheet visible={visible} onClose={onClose} title={`Record a vaccine for ${petName}`} snap="full">
      <Sub>Recorded as given today. The owner’s wallet, license check and reminders update at once.</Sub>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{VACCINE_OPTIONS.map((v) => <Chip key={v} square role="radio" label={v} selected={name === v} onPress={() => setName(v)} />)}</View>
      <Field label="Product (demo)" value={product} onChangeText={setProduct} placeholder={`DEMO ${name} product`} />
      <Field label="Lot number (use a DEMO- value)" value={lot} onChangeText={setLot} autoCapitalize="characters" />
      <Field label="Vaccine expiry (YYYY-MM-DD)" value={expiry} onChangeText={setExpiry} autoCapitalize="none" />
      <Field label="Next due date you set (YYYY-MM-DD)" value={due} onChangeText={setDue} autoCapitalize="none" />
      <Note>Generates a certificate marked “{DEMO_CERT}”. Lot numbers must be obviously fake demo values.</Note>
      <Button label={`Record ${name}`} height={52} fontSize={16} disabled={!ok} onPress={() => { recordVaccine({ petId, name, product, lot: lot.trim(), expiresOn: expiry.trim(), nextDue: due.trim(), by: me?.id }); pushToast(`${name} recorded for ${petName}`); onClose(); }} />
    </BottomSheet>
  );
}

export function WeightBcsSheet({ petId, petName, visible, onClose }: P) {
  const [lbs, setLbs] = useState('');
  const [bcs, setBcs] = useState<number | null>(null);
  const valid = num(lbs) > 0 || bcs !== null;
  return (
    <BottomSheet visible={visible} onClose={onClose} title={`Weight and body condition · ${petName}`}>
      <Field label="Weight (lbs)" value={lbs} onChangeText={setLbs} keyboardType="decimal-pad" placeholder="48" />
      <Sub>Body condition score (1–9)</Sub>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => <Chip key={n} square role="radio" label={String(n)} selected={bcs === n} onPress={() => setBcs(n)} />)}</View>
      <Button label="Save" height={52} fontSize={16} disabled={!valid} onPress={() => { if (num(lbs) > 0) recordWeight(petId, num(lbs)); if (bcs !== null) recordBcs(petId, bcs); setLbs(''); setBcs(null); pushToast('Saved to the chart'); onClose(); }} />
    </BottomSheet>
  );
}

export function HealthyRangeSheet({ petId, petName, visible, onClose }: P) {
  const [min, setMin] = useState('');
  const [max, setMax] = useState('');
  const ok = num(min) > 0 && num(max) >= num(min);
  return (
    <BottomSheet visible={visible} onClose={onClose} title={`Healthy weight range · ${petName}`}>
      <Sub>The owner sees this band on the weight chart. Only you set it.</Sub>
      <Field label="Lowest (lbs)" value={min} onChangeText={setMin} keyboardType="decimal-pad" />
      <Field label="Highest (lbs)" value={max} onChangeText={setMax} keyboardType="decimal-pad" />
      <Button label="Set range" height={52} fontSize={16} disabled={!ok} onPress={() => { setHealthyRange(petId, num(min), num(max)); pushToast('Healthy range set'); onClose(); }} />
    </BottomSheet>
  );
}

export function AddMedSheet({ petId, petName, visible, onClose }: P) {
  const [name, setName] = useState('');
  const [dose, setDose] = useState('');
  const [sched, setSched] = useState('');
  const [refill, setRefill] = useState(plusYear(TODAY_ISO));
  return (
    <BottomSheet visible={visible} onClose={onClose} title={`Add a medication · ${petName}`} snap="full">
      <Field label="Medication" value={name} onChangeText={setName} />
      <Field label="Dose" value={dose} onChangeText={setDose} placeholder="1 chew (demo dose)" />
      <Field label="Schedule" value={sched} onChangeText={setSched} placeholder="Monthly" />
      <Field label="Refill date (YYYY-MM-DD)" value={refill} onChangeText={setRefill} autoCapitalize="none" />
      <Button label="Add medication" height={52} fontSize={16} disabled={!name.trim() || !isoOk(refill)} onPress={() => { addMedication(petId, { name, dose, schedule: sched, refillOn: refill.trim() }); setName(''); setDose(''); setSched(''); pushToast('Medication added'); onClose(); }} />
    </BottomSheet>
  );
}

export function FollowUpSheet({ petId, petName, visible, onClose }: P) {
  const [text, setText] = useState('');
  const [due, setDue] = useState(addIsoDays(TODAY_ISO, 14));
  return (
    <BottomSheet visible={visible} onClose={onClose} title={`Follow-up task · ${petName}`}>
      <Field label="Task" value={text} onChangeText={setText} multiline placeholder="Recheck weight in two weeks" />
      <Field label="Due (YYYY-MM-DD)" value={due} onChangeText={setDue} autoCapitalize="none" />
      <Button label="Add task" height={52} fontSize={16} disabled={!text.trim() || !isoOk(due)} onPress={() => { addFollowUp(petId, text, due.trim()); setText(''); pushToast('Task added'); onClose(); }} />
    </BottomSheet>
  );
}

export function RequestRecordsSheet({ petId, petName, visible, onClose }: P) {
  const [clinic, setClinic] = useState('');
  return (
    <BottomSheet visible={visible} onClose={onClose} title={`Request records · ${petName}`}>
      <Sub>Demo request: nothing is sent to a real clinic.</Sub>
      <Field label="Previous clinic (demo name)" value={clinic} onChangeText={setClinic} placeholder="Demo Animal Clinic" />
      <Button label="Send request" height={52} fontSize={16} disabled={!clinic.trim()} onPress={() => { requestRecordsFrom(petId, clinic); setClinic(''); pushToast('Records requested (demo)'); onClose(); }} />
    </BottomSheet>
  );
}
