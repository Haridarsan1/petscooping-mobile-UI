import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { AnimatedPressable as Pressable } from '../motion/AnimatedPressable';
import { Illustration, IllustrationName } from '../illustrations';
import { Button } from '../Button';
import { Text } from '../ScaledText';
import { fmtMin, Item, ItemKind, itemSource, PATTERN_ACTION, routineSource, Status, STATUS_WORD } from '../../data/careCore';
import { actorName, routineOf, usePatterns } from '../../data/careLog';
import { useT } from '../../data/i18n';
import { useCan } from '../../data/session';
import { openAskOwner } from '../../data/ui';
import { go } from '../../nav';
import type { Pet } from '../../data/types';
import { colors, fonts } from '../../theme';

const ART: Record<ItemKind, IllustrationName> = { feed: 'bowl', water: 'water', walk: 'leash', potty: 'yard', litter: 'litterBox', groom: 'brush', med: 'pill' };
const ROUTE: Record<ItemKind, string> = { feed: 'feed', water: 'water', walk: 'walk', potty: 'potty', litter: 'litter', groom: 'brush', med: 'meds' };
const TONE: Record<Status, { bg: string; fg: string; glyph: string }> = {
  done: { bg: colors.leafTint, fg: colors.leafInk, glyph: 'M5 12.5l4.5 4.5L19 7.5' },
  late: { bg: colors.pinkTint, fg: colors.coral, glyph: 'M12 6v6l4 2' },
  skipped: { bg: colors.surface, fg: colors.text3, glyph: 'M6 12h12' },
  'not-logged': { bg: colors.surface, fg: colors.text3, glyph: 'M12 8v.5M12 12v4' },
};

function StatusGlyph({ s }: { s: Status }) {
  const tone = TONE[s];
  return (
    <View style={[styles.glyph, { backgroundColor: tone.bg }]}>
      <Svg width={18} height={18} viewBox="0 0 24 24"><Path d={tone.glyph} stroke={tone.fg} strokeWidth={3.4} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>
    </View>
  );
}

function Row({ pet, it }: { pet: Pick<Pet, 'id'>; it: Item }) {
  const t = useT();
  const can = useCan('care.log');
  const [open, setOpen] = useState(false);
  const word = it.entry && it.status === 'late' ? 'Logged late' : STATUS_WORD[it.status];
  const label = `${t(it.label)}${it.minutes !== null ? ` ${fmtMin(it.minutes)}` : ''}`;
  return (
    <View>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} accessibilityLabel={`${label}, ${t(word)}`} onPress={() => setOpen((o) => !o)} style={styles.row}>
        <Illustration name={ART[it.kind]} size={34} />
        <View style={{ flex: 1 }}>
          <Text style={styles.name} numberOfLines={1}>{t(it.label)}</Text>
          {it.minutes !== null ? <Text style={styles.time}>{fmtMin(it.minutes)}</Text> : null}
        </View>
        <StatusGlyph s={it.status} />
      </Pressable>
      {open ? (
        <View style={styles.detail}>
          <Text accessibilityLiveRegion="polite" style={styles.source}>{t(word)} · {itemSource(it).replace(/^(Late · )?/, '')}</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {it.entry ? <Button label={t('Edit')} variant="light" height={44} flex onPress={() => go(`/care/entry/${it.entry!.id}`)} /> : null}
            {!it.entry || it.status === 'skipped' ? <Button label={t('Log')} variant="green" height={44} flex onPress={() => (can ? go(`/care/do/${ROUTE[it.kind]}?pet=${pet.id}${it.id.includes('@') ? `&slot=${encodeURIComponent(it.id)}` : ''}`) : openAskOwner('log care'))} /> : null}
          </View>
        </View>
      ) : null}
    </View>
  );
}

/**
 * Today's routine, as a list: only what the owner set up (plus the vet's medicines). Each row shows its status; tapping
 * one shows where the value came from ("Logged by Alex · 7:42 AM") and lets you log or edit it.
 */
export function RoutineCard({ pet, items }: { pet: Pick<Pet, 'id' | 'name'>; items: Item[] }) {
  const t = useT();
  const canSetup = useCan('routine.edit');
  const routine = routineOf(pet.id);
  const patterns = usePatterns(pet.id);
  const done = items.filter((i) => i.entry && i.entry.status === 'done').length;
  return (
    <View style={styles.card}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text accessibilityRole="header" style={styles.title}>{t('Today’s routine')}</Text>
        {items.length ? <Text style={styles.count}>{done} {t('of')} {items.length}</Text> : null}
      </View>
      {items.length === 0 ? (
        <View style={{ alignItems: 'center', gap: 10, paddingVertical: 6 }}>
          <Illustration name="house" size={64} />
          <Text style={styles.name}>{t('Not set up')}</Text>
          <Button label={t('Set up')} variant="primary" height={48} onPress={() => (canSetup ? go(`/pets/${pet.id}/routine`) : openAskOwner('set up the care routine'))} />
        </View>
      ) : items.map((it) => <Row key={it.id} pet={pet} it={it} />)}
      {patterns.map((p) => (
        <View key={p.id} style={styles.pattern}>
          <Text style={styles.patternTxt}>{p.text}</Text>
          <Button label={t(PATTERN_ACTION)} variant="light" height={44} onPress={() => go('/chat')} />
        </View>
      ))}
      <View style={styles.footer}>
        <Button label={t('History')} variant="light" height={44} flex onPress={() => go(`/care/history?pet=${pet.id}`)} />
        <Button label={t('Share with my vet')} variant="light" height={44} flex onPress={() => go(`/care/share?pet=${pet.id}`)} />
      </View>
      {routine ? <Text style={styles.meta}>{t(routineSource(routine, actorName()))}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { marginHorizontal: 20, backgroundColor: colors.card, borderRadius: 28, padding: 16, gap: 6, borderBottomWidth: 4, borderBottomColor: colors.lip },
  title: { fontFamily: fonts.bodyXBold, fontSize: 13, letterSpacing: 1, textTransform: 'uppercase', color: colors.text3 },
  count: { fontFamily: fonts.heading, fontSize: 22, color: colors.charcoal },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, paddingVertical: 4 },
  name: { fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.charcoal },
  time: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.text3 },
  glyph: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  detail: { gap: 8, paddingBottom: 8, paddingLeft: 46 },
  source: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.leafInk },
  pattern: { backgroundColor: colors.goldTint, borderRadius: 18, padding: 12, gap: 8, marginTop: 6 },
  patternTxt: { fontFamily: fonts.bodyXBold, fontSize: 15, lineHeight: 20, color: colors.charcoal },
  footer: { flexDirection: 'row', gap: 8, marginTop: 8 },
  meta: { fontFamily: fonts.bodyBold, fontSize: 12, color: colors.text3, textAlign: 'center', marginTop: 4 },
});
