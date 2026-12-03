import React, { useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Line, Polyline, Rect, Text as SvgText } from 'react-native-svg';
import { BottomSheet } from '../BottomSheet';
import { Button } from '../Button';
import { Chip } from '../Chip';
import { Card, Field, H, Note, Row, Strong, Sub } from './kit';
import { Text } from '../ScaledText';
import { Illustration, IllustrationName } from '../illustrations';
import { SYMPTOM_KINDS, WORRY_LINE, addSymptom, askVet, bcsOf, fmtDate, petName as nameOf, profileOf, questionsOf, symptomsOf, useRecords, weightsOf } from '../../data/petRecords';
import { entriesFor, useWellness } from '../../data/wellness';
import { useScreenState } from '../../data/demoState';
import { pushToast } from '../../data/ui';
import { go } from '../../nav';
import { colors, fonts } from '../../theme';

/** Icons for the symptom chips. Illustrations only: nothing here names or diagnoses a condition. */
const SYMPTOM_ART: Record<string, IllustrationName> = { Appetite: 'bowl', Energy: 'ball', Vomiting: 'water', Diarrhea: 'poopBag', Itching: 'brush', Limping: 'leash', Other: 'stethoscope' };

/** Weight line with the vet-set healthy band. The band exists only when a vet entered it. */
function WeightChart({ petId }: { petId: string }) {
  const pts = weightsOf(petId);
  const range = profileOf(petId)?.healthyRange ?? null;
  const W = 300, Hh = 150, padX = 28;
  if (pts.length < 2) return <Sub>Not enough weigh-ins yet.</Sub>;
  const vals = pts.map((p) => p.lbs).concat(range ? [range.min, range.max] : []);
  const lo = Math.min(...vals) - 1, hi = Math.max(...vals) + 1;
  const y = (v: number) => 14 + (1 - (v - lo) / (hi - lo)) * (Hh - 38);
  const x = (i: number) => padX + (i * (W - padX * 2)) / (pts.length - 1);
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`Weight chart, latest ${pts[pts.length - 1].lbs} pounds${range ? `, vet-set healthy range ${range.min} to ${range.max}` : ''}`}>
      <Svg width="100%" height={Hh} viewBox={`0 0 ${W} ${Hh}`}>
        {range ? <Rect x={padX - 8} y={y(range.max)} width={W - padX * 2 + 16} height={Math.max(2, y(range.min) - y(range.max))} rx={8} fill={colors.leafTint} /> : null}
        {range ? <SvgText x={padX - 4} y={y(range.max) - 3} fontSize={13} fontFamily={fonts.bodyBold} fill={colors.leafInk}>Healthy {range.min}–{range.max}</SvgText> : null}
        <Polyline points={pts.map((p, i) => `${x(i)},${y(p.lbs)}`).join(' ')} fill="none" stroke={colors.coral} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />
        {pts.map((p, i) => <Circle key={p.id} cx={x(i)} cy={y(p.lbs)} r={4.5} fill={colors.coral} />)}
        {pts.map((p, i) => <SvgText key={`t${p.id}`} x={x(i)} y={Hh - 4} fontSize={13} textAnchor="middle" fontFamily={fonts.bodyBold} fill={colors.text3}>{fmtDate(p.on)}</SvgText>)}
        <Line x1={padX - 8} x2={W - padX + 8} y1={Hh - 20} y2={Hh - 20} stroke={colors.border} strokeWidth={1} />
      </Svg>
    </View>
  );
}

/** Monitoring: weight with healthy band, BCS history, life stage, symptom log, vet questions and wellness check-ins. */
export function MonitoringTab({ petId, petName, stageLabel, ageLabel, canLog }: { petId: string; petName: string; stageLabel: string; ageLabel?: string; canLog: boolean }) {
  useRecords();
  useWellness();
  const mode = useScreenState();
  const [sheet, setSheet] = useState<'symptom' | 'ask' | null>(null);
  const [kinds, setKinds] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const [ask, setAsk] = useState('');
  const [sent, setSent] = useState<null | 'flag' | 'ok'>(null);
  const range = profileOf(petId)?.healthyRange;
  const w = weightsOf(petId);
  const bcs = bcsOf(petId);
  const log = symptomsOf(petId);
  const qs = questionsOf(petId);
  const checks = entriesFor(petId);
  void mode;
  const submit = () => {
    const e = addSymptom(petId, kinds, note);
    if (!e) return;
    setSent(e.flagged ? 'flag' : 'ok');
    setKinds([]); setNote('');
    if (e.flagged) pushToast('Flagged for the care team');
  };
  return (
    <View style={{ gap: 14 }}>
      <Card>
        <H>Weight</H>
        <WeightChart petId={petId} />
        <Sub>Latest {w[w.length - 1]?.lbs ?? '–'} lbs{range ? ` · healthy range ${range.min}–${range.max} lbs, set by your vet` : ' · your vet has not set a healthy range yet'}</Sub>
      </Card>
      <Card>
        <H>Body condition score</H>
        {bcs.length === 0 ? <Sub>Your vet records this at checkups (scale 1–9).</Sub> : bcs.map((b) => <Row key={b.id}><Strong style={{ flex: 1, fontSize: 15 }}>{fmtDate(b.on)}</Strong><Text style={{ fontFamily: fonts.headingBold, fontSize: 18, color: colors.charcoal }}>{b.score}/9</Text></Row>)}
        <Note>Only your vet records a score.</Note>
      </Card>
      <Card tone="gold">
        <H style={{ color: colors.goldDark }}>Age and life stage</H>
        <Text style={{ fontFamily: fonts.bodyBold, fontSize: 15, color: colors.goldDark }}>{petName} · {ageLabel ?? 'age on file'} · {stageLabel}</Text>
        <Button label="What’s next for me" variant="outline" height={44} fontSize={14} onPress={() => go(`/pets/${petId}`)} />
      </Card>
      <Card>
        <H>Symptom log</H>
        <Sub>Note anything you notice. It goes to your care team.</Sub>
        {canLog ? <Button label="Log a symptom" variant="dark" height={48} fontSize={15} onPress={() => { setSent(null); setSheet('symptom'); }} /> : null}
        {log.length === 0 ? <Note>Nothing logged.</Note> : log.slice(0, 5).map((e) => <Sub key={e.id}>{fmtDate(e.on)} · {e.kinds.join(', ') || 'Note'}{e.note ? `: ${e.note}` : ''}{e.flagged ? ' · flagged' : ''}</Sub>)}
        <Note>{WORRY_LINE}</Note>
      </Card>
      <Card>
        <H>Ask the vet</H>
        {qs.map((q) => <View key={q.id} style={{ gap: 2 }}><Strong style={{ fontSize: 15 }}>{q.text}</Strong><Sub>{q.answer ? `${q.answeredBy}: ${q.answer}` : 'Waiting for the vet'}</Sub></View>)}
        <Button label="Ask a question" variant="outline" height={48} fontSize={15} onPress={() => setSheet('ask')} />
      </Card>
      {checks.length ? (
        <Card tone="sage">
          <H>Wellness check-ins</H>
          {checks.slice(0, 3).map((c) => <Sub key={c.id}>{c.week}{c.flagged ? ' · a gentle call was offered' : ''}</Sub>)}
        </Card>
      ) : null}
      <BottomSheet visible={sheet === 'symptom'} onClose={() => setSheet(null)} title={`Log a symptom for ${nameOf(petId)}`}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {SYMPTOM_KINDS.map((k) => <Chip key={k} role="switch" label={k} left={<Illustration name={SYMPTOM_ART[k] ?? 'stethoscope'} size={24} />} selected={kinds.includes(k)} onPress={() => setKinds((a) => (a.includes(k) ? a.filter((x) => x !== k) : [...a, k]))} />)}
        </View>
        <Field label="Note (optional)" multiline value={note} onChangeText={setNote} placeholder="What did you notice, and since when?" />
        {sent ? <Card tone={sent === 'flag' ? 'gold' : 'sage'}><Strong style={{ fontSize: 15 }}>{sent === 'flag' ? 'Saved and flagged for the care team' : 'Saved'}</Strong><Sub>If you’re worried, message the care team.</Sub></Card> : null}
        <Button label="Save entry" height={52} fontSize={16} disabled={!kinds.length && !note.trim()} onPress={submit} />
        <Button label="Message the care team" variant="outline" height={48} fontSize={15} onPress={() => { setSheet(null); go('/chat'); }} />
        <Note>{WORRY_LINE}</Note>
      </BottomSheet>
      <BottomSheet visible={sheet === 'ask'} onClose={() => setSheet(null)} title="Ask the vet">
        <Field label="Your question" multiline value={ask} onChangeText={setAsk} placeholder="Ask about records, schedules or what to expect" />
        <Button label="Send to the vet" height={52} fontSize={16} disabled={!ask.trim()} onPress={() => { askVet(petId, ask); setAsk(''); setSheet(null); pushToast('Sent to the vet'); }} />
        <Note>Not for emergencies. For urgent concerns contact your vet or use Emergency help.</Note>
      </BottomSheet>
    </View>
  );
}
