import { TODAY_ISO } from '../../../src/data/today';
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { Redirect, useLocalSearchParams } from 'expo-router';
import { Text } from '../../../src/components/ScaledText';
import { BackButton } from '../../../src/components/BackButton';
import { Button } from '../../../src/components/Button';
import { Chip } from '../../../src/components/Chip';
import { ChoiceRow, Stepper, WhenRow } from '../../../src/components/care/LogControls';
import { Illustration, IllustrationName } from '../../../src/components/illustrations';
import { Detail, Eaten, editEntry, deleteEntry, entrySource, entryText, fmtMin, GroomJob, nowMinutes, PottyKind, restoreEntry, useEntry } from '../../../src/data/careLog';
import { useT } from '../../../src/data/i18n';
import { petName } from '../../../src/data/petRecords';
import { useCan } from '../../../src/data/session';
import { pushToast } from '../../../src/data/ui';
import { back, useTopPad } from '../../../src/nav';
import { colors, fonts, type, cardEdge } from '../../../src/theme';

const ART: Record<string, IllustrationName> = { feed: 'bowl', water: 'water', walk: 'leash', potty: 'yard', litter: 'litterBox', treat: 'treat', groom: 'brush', med: 'pill', play: 'ball' };
const TITLE: Record<string, string> = { feed: 'Meal', water: 'Water', walk: 'Walk', potty: 'Potty', litter: 'Litter check', treat: 'Treat', groom: 'Grooming', med: 'Medicine', play: 'Play' };
const EATEN: { id: Eaten; label: string; art: IllustrationName; dim: number }[] = [{ id: 'all', label: 'Ate all', art: 'bowl', dim: 0 }, { id: 'some', label: 'Ate some', art: 'bowl', dim: 0.5 }, { id: 'none', label: 'Ate none', art: 'bowl', dim: 1 }];
const POTTY: { id: PottyKind; label: string; art: IllustrationName }[] = [{ id: 'outside', label: 'Outside', art: 'yard' }, { id: 'inside', label: 'Inside', art: 'house' }, { id: 'accident', label: 'Accident', art: 'poopBag' }];
const LITTER: { id: 'normal' | 'unusual'; label: string; art: IllustrationName }[] = [{ id: 'normal', label: 'Normal', art: 'litterBox' }, { id: 'unusual', label: 'Unusual', art: 'stethoscope' }];
const JOBS: GroomJob[] = ['brush', 'nails', 'bath', 'teeth', 'ears'];
const JOB_LABEL: Record<GroomJob, string> = { brush: 'Brushed', nails: 'Nails', bath: 'Bath', teeth: 'Teeth', ears: 'Ears' };

/** Edit or delete one log. Changes keep the old values in the history, and a delete can be undone. */
export default function EntryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const entry = useEntry(String(id));
  const can = useCan('care.log');
  if (!can || !entry) return <Redirect href="/" />;
  return <EntryForm key={entry.id + entry.history.length} entryId={entry.id} />;
}

function EntryForm({ entryId }: { entryId: string }) {
  const t = useT();
  const top = useTopPad();
  const e = useEntry(entryId)!;
  const [at, setAt] = useState(e.at);
  const [detail, setDetail] = useState<Detail>(e.detail);
  const [reason, setReason] = useState(e.reason);
  const max = e.day === TODAY_ISO ? nowMinutes() : 24 * 60 - 1;
  const changed = at !== e.at || JSON.stringify(detail) !== JSON.stringify(e.detail) || reason !== e.reason;
  const save = () => { editEntry(e.id, { at, detail, reason }); pushToast('Saved'); back('/'); };
  const del = () => {
    deleteEntry(e.id);
    back('/');
    pushToast(`${t(TITLE[e.kind])} ${t('deleted')}`, { label: t('Undo'), onPress: () => { restoreEntry(e.id); } });
  };
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.root}>
      <View style={[styles.topBar, { top }]}>
        <BackButton variant="close" fallback="/" />
        <Text accessibilityRole="header" style={[type.h2, { flex: 1 }]}>{t(TITLE[e.kind])} · {petName(e.petId)}</Text>
      </View>
      <ScrollView style={{ marginTop: top + 60 }} contentContainerStyle={{ padding: 20, paddingBottom: 150, gap: 16, alignItems: 'center' }}>
        <Illustration name={ART[e.kind]} size={72} />
        <Text accessibilityLiveRegion="polite" style={styles.source}>{entrySource({ ...e })}</Text>
        {e.status === 'skipped' ? <Text style={styles.reason}>{t('Skipped')}{reason ? ` · ${reason}` : ''}</Text> : null}
        {e.kind === 'feed' && e.status === 'done' ? <ChoiceRow options={EATEN} value={detail.eaten ?? null} onChange={(v) => setDetail({ ...detail, eaten: v })} /> : null}
        {e.kind === 'potty' ? <ChoiceRow options={POTTY} value={detail.potty ?? null} onChange={(v) => setDetail({ ...detail, potty: v })} /> : null}
        {e.kind === 'litter' ? <ChoiceRow options={LITTER} value={detail.litter ?? null} onChange={(v) => setDetail({ ...detail, litter: v })} /> : null}
        {e.kind === 'water' ? (
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Chip label={t('Drinking more')} selected={detail.drinking === 'more'} onPress={() => setDetail({ ...detail, drinking: detail.drinking === 'more' ? undefined : 'more' })} />
            <Chip label={t('Drinking less')} selected={detail.drinking === 'less'} onPress={() => setDetail({ ...detail, drinking: detail.drinking === 'less' ? undefined : 'less' })} />
          </View>
        ) : null}
        {(e.kind === 'walk' || e.kind === 'play') && e.status === 'done' ? (
          <Stepper label="Minutes" big value={`${detail.minutes ?? 0} min`} minusLabel="5 fewer minutes" plusLabel="5 more minutes" onMinus={() => setDetail({ ...detail, minutes: Math.max(1, (detail.minutes ?? 5) - 5) })} onPlus={() => setDetail({ ...detail, minutes: Math.min(480, (detail.minutes ?? 0) + 5) })} />
        ) : null}
        {e.kind === 'groom' ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
            {JOBS.map((j) => <Chip key={j} label={t(JOB_LABEL[j])} selected={!!detail.did?.includes(j)} onPress={() => { const cur = detail.did ?? []; setDetail({ ...detail, did: cur.includes(j) ? cur.filter((x) => x !== j) : [...cur, j] }); }} />)}
          </View>
        ) : null}
        {e.status === 'skipped' ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
            {['Rain', 'Not home', 'Pet refused', 'Missed'].map((r) => <Chip key={r} label={t(r)} selected={reason === r} onPress={() => setReason(r)} />)}
          </View>
        ) : null}
        <WhenRow at={at} onChange={setAt} max={max} />
        <View style={styles.history} accessibilityRole="list">
          <Text style={styles.histTitle}>{t('History')}</Text>
          {e.history.map((h, i) => <Text key={i} style={styles.histRow}>{fmtMin(h.at)} · {h.by} · {t(h.what)}</Text>)}
          <Text style={styles.histRow}>{entryText(e)}</Text>
        </View>
      </ScrollView>
      <View style={styles.footer}>
        <Button label={t('Delete')} variant="light" height={52} flex onPress={del} />
        <Button label={t('Save')} variant="green" height={52} flex disabled={!changed} onPress={save} />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.cream },
  topBar: { position: 'absolute', left: 20, right: 20, flexDirection: 'row', alignItems: 'center', gap: 12, zIndex: 2 },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', gap: 10, backgroundColor: colors.card, borderTopWidth: 1, borderTopColor: colors.border, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 30 },
  source: { fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.leafInk, textAlign: 'center' },
  reason: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.text2 },
  history: { alignSelf: 'stretch', backgroundColor: colors.card, borderRadius: 20, padding: 14, gap: 4, ...cardEdge },
  histTitle: { fontFamily: fonts.bodyXBold, fontSize: 13, letterSpacing: 1, textTransform: 'uppercase', color: colors.text3 },
  histRow: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.text2 },
});
