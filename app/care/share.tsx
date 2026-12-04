import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Text } from '../../src/components/ScaledText';
import { BackButton } from '../../src/components/BackButton';
import { Button } from '../../src/components/Button';
import { Chip } from '../../src/components/Chip';
import { Illustration } from '../../src/components/illustrations';
import { useEntries, vetSummary, weightPoints } from '../../src/data/careLog';
import { HOUSEHOLD_PETS } from '../../src/data/accounts';
import { useT } from '../../src/data/i18n';
import { petName, TODAY_ISO, useRecords } from '../../src/data/petRecords';
import { currentHouseholdId } from '../../src/data/session';
import { pushToast } from '../../src/data/ui';
import { useTopPad } from '../../src/nav';
import { colors, fonts, type, cardEdge } from '../../src/theme';

/** Share with my vet (demo): a 14 or 30 day summary of the owner's own logs, each line with its source. Nothing is sent anywhere. */
export default function ShareWithVet() {
  const { pet } = useLocalSearchParams<{ pet?: string }>();
  const t = useT();
  const top = useTopPad();
  const pets = HOUSEHOLD_PETS[currentHouseholdId()];
  const [petId, setPetId] = useState(pets.includes(String(pet)) ? String(pet) : pets[0]);
  const [days, setDays] = useState<14 | 30>(14);
  const [link, setLink] = useState<string | null>(null);
  const [show, setShow] = useState(false);
  const entries = useEntries(petId);
  useRecords();
  const s = vetSummary({ entries, petId, petName: petName(petId), today: TODAY_ISO, days, weights: weightPoints(petId) });
  const reset = () => setLink(null);
  return (
    <View style={styles.root}>
      <View style={[styles.topBar, { top }]}>
        <BackButton fallback="/" />
        <Text accessibilityRole="header" style={[type.h2, { flex: 1 }]}>{t('Share with my vet')}</Text>
      </View>
      <ScrollView style={{ marginTop: top + 60 }} contentContainerStyle={{ padding: 20, paddingBottom: 60, gap: 14 }}>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          {pets.map((p) => <Chip key={p} label={petName(p)} selected={petId === p} onPress={() => { setPetId(p); reset(); }} />)}
          <Chip label={t('14 days')} selected={days === 14} onPress={() => { setDays(14); reset(); }} />
          <Chip label={t('30 days')} selected={days === 30} onPress={() => { setDays(30); reset(); }} />
        </View>
        {link ? (
          <View style={styles.card}>
            <Text style={styles.title}>{link}</Text>
            <Text style={styles.sub}>{t('Demo link · expires in 7 days · not shared with anyone')}</Text>
            <Button label={t('Stop sharing')} variant="light" height={48} onPress={() => { setLink(null); pushToast('Link removed'); }} />
          </View>
        ) : (
          <View style={{ gap: 10 }}>
            <View style={{ alignItems: 'center' }}><Illustration name="stethoscope" size={72} /></View>
            <Button label={t('Create link')} variant="green" height={56} onPress={() => setLink(`pawkeep.demo/share/${petId}-${days}d`)} />
            <Button label={t('Save as PDF')} variant="light" height={52} onPress={() => pushToast('PDF is a demo preview and was not saved')} />
          </View>
        )}
        <Chip label={t(show ? 'Hide preview' : 'Preview')} selected={show} onPress={() => setShow((v) => !v)} />
        {show ? <View style={styles.card} accessibilityLabel={`${petName(petId)}, ${s.from} to ${s.to}`}>
          <Text style={styles.title}>{petName(petId)} · {s.from} – {s.to}</Text>
          {s.lines.length === 0 ? <Text style={styles.sub}>{t('Not logged yet')}</Text> : s.lines.map((l, i) => (
            <View key={i} style={styles.line}>
              <Text style={styles.label}>{t(l.label)}</Text>
              <Text style={styles.value}>{l.value}</Text>
              <Text style={styles.src}>{t(l.source)}</Text>
            </View>
          ))}
          {s.flags.map((f) => <Text key={f} style={styles.flag}>{f}</Text>)}
          <Text style={styles.src}>{t('Logged by')} {s.loggedBy.join(', ') || '—'}. {t('Not medical advice.')}</Text>
        </View> : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.cream },
  topBar: { position: 'absolute', left: 20, right: 20, flexDirection: 'row', alignItems: 'center', gap: 12, zIndex: 2 },
  card: { backgroundColor: colors.card, borderRadius: 22, padding: 14, gap: 8, ...cardEdge },
  title: { fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.charcoal },
  line: { gap: 1 },
  label: { fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.text3, textTransform: 'uppercase', letterSpacing: 0.8 },
  value: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.charcoal },
  src: { fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.leafInk },
  sub: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text2 },
  flag: { fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.goldDark, backgroundColor: colors.goldTint, borderRadius: 12, padding: 8 },
});
