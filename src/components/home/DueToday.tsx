import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AnimatedPressable as Pressable } from '../motion/AnimatedPressable';
import { Illustration, IllustrationName } from '../illustrations';
import { Button } from '../Button';
import { Text } from '../ScaledText';
import { ChevronRight } from '../Icons';
import { fmtMin, Item, ItemKind } from '../../data/careCore';
import { dueToday } from '../../data/homeData';
import { useT } from '../../data/i18n';
import { useCan } from '../../data/session';
import { openAskOwner } from '../../data/ui';
import { go } from '../../nav';
import { colors, fonts, radius, cardEdge } from '../../theme';

const ART: Record<ItemKind, IllustrationName> = { feed: 'bowl', water: 'water', walk: 'leash', potty: 'yard', litter: 'litterBox', groom: 'brush', med: 'pill' };
const ROUTE: Record<ItemKind, string> = { feed: 'feed', water: 'water', walk: 'walk', potty: 'potty', litter: 'litter', groom: 'brush', med: 'meds' };
export const MAX_DUE = 3;

/** "Due today": only what the routine and the vet's record say is still waiting. Three at most, then "See all". */
export function DueToday({ petId, petName, items, hasRoutine }: { petId: string; petName: string; items: Item[]; hasRoutine: boolean }) {
  const t = useT();
  const canSetup = useCan('routine.edit');
  const due = dueToday(items);
  const shown = due.slice(0, MAX_DUE);
  return (
    <View style={s.card}>
      <View style={s.head}>
        <Text accessibilityRole="header" style={s.title}>{t('Due today')}</Text>
        {due.length > MAX_DUE ? <Text style={s.more}>{due.length - MAX_DUE} {t('more')}</Text> : null}
      </View>
      {items.length === 0 ? (
        <View style={{ gap: 8 }}>
          <Text style={s.empty}>{hasRoutine ? t('Nothing due today.') : t('Nothing set up yet. Start with {name}’s meals.', { name: petName })}</Text>
          {!hasRoutine ? <Button label={t('Set up routine')} variant="primary" height={44} fontSize={15} onPress={() => (canSetup ? go(`/pets/${petId}/routine`) : openAskOwner('set up the care routine'))} /> : null}
        </View>
      ) : shown.length === 0 ? (
        <Text style={s.empty}>{t('All done for today ✓')}</Text>
      ) : shown.map((it) => (
        <Pressable
          key={it.id}
          accessibilityRole="button"
          accessibilityLabel={`${t(it.label)}${it.minutes !== null ? ` ${fmtMin(it.minutes)}` : ''}${it.status === 'late' ? `, ${t('late')}` : ''}. ${t('Log it')}`}
          onPress={() => go(`/care/do/${ROUTE[it.kind]}?pet=${petId}${it.id.includes('@') ? `&slot=${encodeURIComponent(it.id)}` : ''}`)}
          style={s.row}
        >
          <Illustration name={ART[it.kind]} size={36} />
          <View style={{ flex: 1 }}>
            <Text style={s.name} numberOfLines={1}>{t(it.label)}</Text>
            <Text style={[s.sub, it.status === 'late' ? { color: colors.coral } : null]}>{it.minutes !== null ? fmtMin(it.minutes) : it.vet ? t('From your vet') : t('Today')}{it.status === 'late' ? ` · ${t('late')}` : ''}</Text>
          </View>
          <ChevronRight size={18} color={colors.text3} />
        </Pressable>
      ))}
      {items.length > 0 ? <Button label={t('See all')} variant="light" height={44} fontSize={15} onPress={() => go(`/care/history?pet=${petId}`)} /> : null}
    </View>
  );
}

const s = StyleSheet.create({
  card: { marginHorizontal: 20, backgroundColor: colors.card, borderRadius: radius.xl, padding: 14, gap: 6, ...cardEdge },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  title: { fontFamily: fonts.bodyXBold, fontSize: 17, letterSpacing: -0.2, color: colors.charcoal },
  more: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.text3 },
  row: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 12 },
  name: { fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.charcoal },
  sub: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.text3 },
  empty: { fontFamily: fonts.bodyBold, fontSize: 15, lineHeight: 21, color: colors.text2 },
});
