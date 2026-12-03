import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AnimatedPressable as Pressable } from '../motion/AnimatedPressable';
import { Text } from '../ScaledText';
import { CheckIcon, ChevronRight } from '../Icons';
import { useT } from '../../data/i18n';
import { go } from '../../nav';
import { colors, fonts, radius } from '../../theme';

export type FirstStep = { id: 'routine' | 'records' | 'lesson'; label: string; done: boolean; href: string };

/** The 3-step checklist for a new owner's first week. Each step is done only when the real thing exists. */
export function FirstWeek({ steps }: { steps: FirstStep[] }) {
  const t = useT();
  const done = steps.filter((x) => x.done).length;
  return (
    <View style={s.card}>
      <View style={s.head}>
        <Text accessibilityRole="header" style={s.title}>{t('Get started')}</Text>
        <Text style={s.count} accessibilityLabel={`${done} ${t('of')} ${steps.length}`}>{done}/{steps.length}</Text>
      </View>
      {steps.map((x) => (
        <Pressable key={x.id} accessibilityRole="button" accessibilityState={{ checked: x.done }} accessibilityLabel={`${t(x.label)}${x.done ? `, ${t('done')}` : ''}`} onPress={() => go(x.href)} style={s.row}>
          <View style={[s.dot, x.done ? s.dotOn : null]}>{x.done ? <CheckIcon size={14} color={colors.onFill} /> : null}</View>
          <Text style={[s.label, x.done ? { color: colors.text3, textDecorationLine: 'line-through' } : null]}>{t(x.label)}</Text>
          {x.done ? null : <ChevronRight size={18} color={colors.text3} />}
        </Pressable>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  card: { marginHorizontal: 20, backgroundColor: colors.card, borderRadius: radius.xl, padding: 14, gap: 4, borderBottomWidth: 4, borderBottomColor: colors.lip },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  title: { fontFamily: fonts.heading, fontSize: 17, color: colors.charcoal },
  count: { fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.text3 },
  row: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 12 },
  dot: { width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderColor: colors.borderStrong, alignItems: 'center', justifyContent: 'center' },
  dotOn: { backgroundColor: colors.leaf, borderColor: colors.leaf },
  label: { flex: 1, fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.charcoal },
});
