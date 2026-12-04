import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AnimatedPressable as Pressable } from '../motion/AnimatedPressable';
import { Illustration, IllustrationName } from '../illustrations';
import { Text } from '../ScaledText';
import { useT } from '../../data/i18n';
import { useCan } from '../../data/session';
import { openAskOwner } from '../../data/ui';
import { go } from '../../nav';
import { colors, fonts, radius } from '../../theme';
import { CARE_COLORS } from '../../theme/careColors';

const BUTTONS: { id: string; label: string; art: IllustrationName; route: string; tint: string; ink: string }[] = [
  { id: 'meal', label: 'Meal', art: 'bowl', route: 'feed', tint: CARE_COLORS.feed.tint, ink: CARE_COLORS.feed.ink },
  { id: 'water', label: 'Water', art: 'water', route: 'water', tint: CARE_COLORS.water.tint, ink: CARE_COLORS.water.ink },
  { id: 'walk', label: 'Walk', art: 'leash', route: 'walk', tint: CARE_COLORS.walk.tint, ink: CARE_COLORS.walk.ink },
  { id: 'meds', label: 'Meds', art: 'pill', route: 'meds', tint: CARE_COLORS.meds.tint, ink: CARE_COLORS.meds.ink },
];

/** Four big picture buttons to log the things people log most. Each one opens the log screen for the pet shown. */
export function QuickLog({ petId }: { petId: string }) {
  const t = useT();
  const can = useCan('care.log');
  return (
    <View accessibilityRole="toolbar" accessibilityLabel={t('Quick log')} style={s.row}>
      {BUTTONS.map((b) => (
        <Pressable key={b.id} accessibilityRole="button" accessibilityLabel={`${t('Log')}: ${t(b.label)}`} onPress={() => (can ? go(`/care/do/${b.route}?pet=${petId}`) : openAskOwner('log care'))} style={[s.btn, { backgroundColor: b.tint }]}>
          <Illustration name={b.art} size={40} />
          <Text style={[s.label, { color: b.ink }]}>{t(b.label)}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  row: { marginHorizontal: 20, flexDirection: 'row', gap: 10 },
  btn: { flex: 1, minHeight: 84, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center', gap: 4, paddingVertical: 8 },
  label: { fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal },
});
