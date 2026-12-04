import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Text } from '../../src/components/ScaledText';
import { BackButton } from '../../src/components/BackButton';
import { Button } from '../../src/components/Button';
import { Chip } from '../../src/components/Chip';
import { AnimatedPressable as Pressable } from '../../src/components/motion/AnimatedPressable';
import { Bars } from '../../src/components/care/Bars';
import { Illustration, IllustrationName } from '../../src/components/illustrations';
import { addDays, dayList, entrySource, entryText, mealsEaten, pottyAccidents, pottyOutside, series, STATUS_WORD, walkMinutes, weightPoints } from '../../src/data/careLog';
import { useEntries } from '../../src/data/careLog';
import { HOUSEHOLD_PETS } from '../../src/data/accounts';
import { useT } from '../../src/data/i18n';
import { petName, TODAY_ISO, useRecords } from '../../src/data/petRecords';
import { currentHouseholdId } from '../../src/data/session';
import { go, useTopPad } from '../../src/nav';
import { colors, fonts, type, cardEdge } from '../../src/theme';

const ART: Record<string, IllustrationName> = { feed: 'bowl', water: 'water', walk: 'leash', potty: 'yard', litter: 'litterBox', treat: 'treat', groom: 'brush', med: 'pill', play: 'ball' };
const label = (iso: string) => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });

/** One pet's log history: a list by day, small charts of what was logged, and weights with their sources. */
export default function History() {
  const { pet } = useLocalSearchParams<{ pet?: string }>();
  const t = useT();
  const top = useTopPad();
  const pets = HOUSEHOLD_PETS[currentHouseholdId()];
  const [petId, setPetId] = useState(pets.includes(String(pet)) ? String(pet) : pets[0]);
  const [days, setDays] = useState<14 | 30>(14);
  const entries = useEntries(petId);
  useRecords();
  const list = dayList(entries, petId, TODAY_ISO, days);
  const has = (k: string) => entries.some((e) => !e.deleted && e.kind === k);
  const weights = weightPoints(petId).slice(-5).reverse();
  return (
    <View style={styles.root}>
      <View style={[styles.topBar, { top }]}>
        <BackButton fallback="/" />
        <Text accessibilityRole="header" style={[type.h2, { flex: 1 }]}>{t('History')}</Text>
      </View>
      <ScrollView style={{ marginTop: top + 60 }} contentContainerStyle={{ padding: 20, paddingBottom: 60, gap: 14 }}>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          {pets.map((p) => <Chip key={p} label={petName(p)} selected={petId === p} onPress={() => setPetId(p)} />)}
          <Chip label={t('14 days')} selected={days === 14} onPress={() => setDays(14)} />
          <Chip label={t('30 days')} selected={days === 30} onPress={() => setDays(30)} />
        </View>
        {has('feed') ? <Bars title={t('Meals eaten')} data={series(entries, petId, TODAY_ISO, days, mealsEaten)} color={colors.sunny} unit={t('meals')} /> : null}
        {has('walk') ? <Bars title={t('Walks')} data={series(entries, petId, TODAY_ISO, days, walkMinutes)} color={colors.leaf} unit="min" /> : null}
        {has('potty') ? <Bars title={t('Potty')} data={series(entries, petId, TODAY_ISO, days, pottyOutside)} extra={series(entries, petId, TODAY_ISO, days, pottyAccidents)} color={colors.leaf} unit={t('times')} legend={t('Pink: not outside')} /> : null}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t('Weight')}</Text>
          {weights.length === 0 ? <Text style={styles.sub}>{t('Not logged yet')}</Text> : weights.map((w) => (
            <Text key={w.on + w.lbs} style={styles.sub}>{w.lbs} lbs · {label(w.on)} · {t(w.source)}</Text>
          ))}
        </View>
        {list.length === 0 ? <Text style={styles.sub}>{t('Not logged yet')}</Text> : list.map((d) => (
          <View key={d.day} style={{ gap: 6 }}>
            <Text style={styles.day}>{d.day === TODAY_ISO ? t('Today') : label(d.day)}</Text>
            {d.entries.map((e) => (
              <Pressable key={e.id} accessibilityRole="button" accessibilityLabel={`${entryText(e)}. ${entrySource(e)}`} onPress={() => go(`/care/entry/${e.id}`)} style={styles.row}>
                <Illustration name={ART[e.kind]} size={34} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowTitle} numberOfLines={1}>{t(entryText(e))}</Text>
                  <Text style={styles.sub} numberOfLines={1}>{entrySource(e)}</Text>
                </View>
                {e.status === 'skipped' ? <Text style={styles.skip}>{t(STATUS_WORD.skipped)}</Text> : null}
              </Pressable>
            ))}
          </View>
        ))}
        <Button label={t('Share with my vet')} variant="light" height={52} onPress={() => go(`/care/share?pet=${petId}`)} />
        <Text style={styles.foot}>{t('From')} {label(addDays(TODAY_ISO, -(days - 1)))}</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.cream },
  topBar: { position: 'absolute', left: 20, right: 20, flexDirection: 'row', alignItems: 'center', gap: 12, zIndex: 2 },
  card: { backgroundColor: colors.card, borderRadius: 22, padding: 14, gap: 6, ...cardEdge },
  cardTitle: { fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal },
  day: { fontFamily: fonts.bodyXBold, fontSize: 13, letterSpacing: 1, textTransform: 'uppercase', color: colors.text3 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.card, borderRadius: 18, padding: 10, minHeight: 56 },
  rowTitle: { fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal },
  sub: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text2 },
  skip: { fontFamily: fonts.bodyXBold, fontSize: 12, color: colors.text3 },
  foot: { fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.text3, textAlign: 'center' },
});
