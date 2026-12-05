import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AnimatedPressable as Pressable } from '../motion/AnimatedPressable';
import { Illustration, IllustrationName } from '../illustrations';
import { Text } from '../ScaledText';
import { addEntry, canLogCare, entriesOf, logMedicine, todayItems, careLogStore } from '../../data/careLog';
import { useCan } from '../../data/session';
import { openAskOwner, pushToast } from '../../data/ui';
import { go } from '../../nav';
import { cardEdge, colors, fonts, radius } from '../../theme';
import { CARE_COLORS } from '../../theme/careColors';
import { TODAY_ISO } from '../../data/today';

type Tap = { id: 'fed' | 'walked' | 'meds'; label: string; done: string; art: IllustrationName; tint: string; ink: string; route: string };
const TAPS: Tap[] = [
  { id: 'fed', label: 'Fed', done: 'Fed ✓', art: 'bowl', tint: CARE_COLORS.feed.tint, ink: CARE_COLORS.feed.ink, route: 'feed' },
  { id: 'walked', label: 'Walked', done: 'Walked ✓', art: 'leash', tint: CARE_COLORS.walk.tint, ink: CARE_COLORS.walk.ink, route: 'walk' },
  { id: 'meds', label: 'Meds', done: 'Given ✓', art: 'pill', tint: CARE_COLORS.meds.tint, ink: CARE_COLORS.meds.ink, route: 'meds' },
];

/**
 * Today: three quick taps. Honest: a tap logs only what is really due (a routine meal, a vet medicine) and says so on the
 * entry ("Logged from Home"); anything else opens the log screen, so nothing is ever recorded that did not happen.
 */
export function TodayTaps({ petId }: { petId: string }) {
  const can = useCan('care.log');
  careLogStore.use();
  const items = todayItems(petId);
  const loggedToday = (kind: 'feed' | 'walk') => entriesOf(petId).some((e) => e.kind === kind && e.day === TODAY_ISO && e.status === 'done');
  const dueFeed = items.find((i) => i.kind === 'feed' && !i.entry);
  const dueMed = items.find((i) => i.kind === 'med' && !i.entry);
  const medsDone = items.some((i) => i.kind === 'med') && !dueMed;
  const done = { fed: loggedToday('feed') && !dueFeed, walked: loggedToday('walk'), meds: medsDone };

  const press = (t: Tap) => {
    if (!can || !canLogCare()) return openAskOwner('log care');
    if (t.id === 'fed' && dueFeed) { addEntry({ petId, kind: 'feed', slot: dueFeed.id, via: 'Home' }); pushToast('Meal logged'); return; }
    if (t.id === 'meds' && dueMed) { logMedicine(dueMed.id.replace(/^med:/, ''), petId, { via: 'Home' }); pushToast('Medicine logged'); return; }
    go(`/care/do/${t.route}?pet=${petId}`);
  };
  return (
    <View style={{ gap: 8 }}>
      <Text accessibilityRole="header" style={s.h}>Today</Text>
      <View accessibilityRole="toolbar" accessibilityLabel="Quick log" style={s.row}>
        {TAPS.map((t) => {
          const d = done[t.id];
          return (
            <Pressable key={t.id} accessibilityRole="button" accessibilityLabel={d ? `${t.done}. Log again` : `Log: ${t.label}`} onPress={() => press(t)} style={[s.btn, { backgroundColor: d ? colors.leafTint : colors.card }, d ? null : cardEdge]}>
              <Illustration name={t.art} size={36} />
              <Text style={[s.label, { color: d ? colors.leafInk : colors.charcoal }]}>{d ? t.done : t.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  h: { marginHorizontal: 20, fontFamily: fonts.bodyXBold, fontSize: 17, letterSpacing: -0.2, color: colors.charcoal },
  row: { marginHorizontal: 20, flexDirection: 'row', gap: 10 },
  btn: { flex: 1, minHeight: 80, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center', gap: 4, paddingVertical: 8 },
  label: { fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal },
});
