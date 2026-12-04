import { ExpiryBanner } from './ExpiryBanner';
import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { AnimatedPressable as Pressable } from '../motion/AnimatedPressable';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Image } from 'expo-image';
import { Text } from '../ScaledText';
import { RoleBadge } from '../Avatar';
import { DayStart, DaySummary } from './DayParts';
import { startDay } from '../../data/proOps';
import { useAccount } from '../../data/session';
import { petImages } from '../../data/images';
import type { Pet } from '../../data/types';
import { go, useTopPad } from '../../nav';
import { colors, fonts, radius, cardEdge } from '../../theme';
import { useReduceMotion } from '../../theme/useReduceMotion';
import { Badge } from '../Badge';
import { TODAY_LABEL } from '../../data/today';

export type DayItem = {
  id: string;
  time: string;
  title: string;
  sub: string;
  image?: Pet['image'];
  tags?: string[];
  done?: boolean;
  href: string;
  cta: string;
};

/** "Today" list for the trainer and the independent vet: dark header, one card per appointment. */
export function StaffDay({ heading, subline, items, footnote, kind, extra }: { heading: string; subline: string; items: DayItem[]; footnote?: string; kind?: 'trainer' | 'vet'; extra?: React.ReactNode }) {
  const top = useTopPad(4);
  const reduce = useReduceMotion();
  const me = useAccount();
  return (
    <View style={styles.root}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 }}>
        <View style={[styles.head, { paddingTop: top + 4 }]}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={{ fontFamily: fonts.heading, fontSize: 15, color: '#fff' }}>PawKeep</Text>
              {me ? <RoleBadge account={me} /> : null}
            </View>
            <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.textOnDark2 }}>{TODAY_LABEL}</Text>
          </View>
          <Text accessibilityRole="header" style={{ fontFamily: fonts.heading, fontSize: 22, color: '#fff' }}>{heading}</Text>
          <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.textOnDark2 }}>{subline}</Text>
        </View>
        <View style={{ paddingHorizontal: 16, paddingTop: 18, gap: 10 }}>
          {me ? <ExpiryBanner staffId={me.id} /> : null}
          {extra}
          {kind && me ? <DayStart kind={kind} proId={me.id} label="Start day" onStart={() => startDay(me.id)} /> : null}
          {items.map((it, i) => (
            <Animated.View key={it.id} entering={reduce ? undefined : FadeInDown.springify().damping(10).stiffness(170).delay(80 + i * 35)} style={[styles.card, it.done ? { opacity: 0.75 } : null]}>
              <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
                {it.image ? (
                  <Image source={petImages[it.image]} style={styles.thumb} accessibilityLabel="" />
                ) : (
                  <View style={[styles.thumb, { backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' }]}>
                    <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.text2 }}>{it.title.slice(0, 1)}</Text>
                  </View>
                )}
                <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                    <Text style={{ flex: 1, fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal }}>{it.title}</Text>
                    <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal }}>{it.time}</Text>
                  </View>
                  <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>{it.sub}</Text>
                </View>
              </View>
              {it.tags?.length ? (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  {it.tags.map((t) => (
                    <Badge key={t} label={t} tone="gold" small />
                  ))}
                </View>
              ) : null}
              <Pressable accessibilityRole="button" accessibilityLabel={`${it.cta}: ${it.title}, ${it.sub}`} onPress={() => go(it.href)} style={styles.open}>
                <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 16, color: '#fff' }}>{it.cta}</Text>
              </Pressable>
            </Animated.View>
          ))}
          {kind && me ? <DaySummary proId={me.id} unit={kind === 'vet' ? 'visits' : 'sessions'} /> : null}
          {footnote ? <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 18, color: colors.text3 }}>{footnote}</Text> : null}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  head: { backgroundColor: colors.inverse, paddingHorizontal: 20, paddingBottom: 20, gap: 12, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  card: { backgroundColor: colors.card, borderRadius: radius.xl, padding: 14, gap: 10, ...cardEdge },
  thumb: { width: 52, height: 52, borderRadius: 16 },
  chip: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5, backgroundColor: colors.goldTint },
  open: { height: 52, borderRadius: 16, backgroundColor: colors.coralFill, alignItems: 'center', justifyContent: 'center' },
});
