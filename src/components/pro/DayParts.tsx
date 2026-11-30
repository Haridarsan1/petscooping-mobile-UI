import { CountUp } from '../motion/CountUp';
import React, { useEffect } from 'react';
import { Linking, Platform, StyleSheet, View } from 'react-native';
import { AnimatedPressable as Pressable } from '../motion/AnimatedPressable';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { Button } from '../Button';
import { Text } from '../ScaledText';
import { directionsUrl } from '../../data/directions';
import { directoryFor } from '../../data/households';
import { SUPPLIES, WEATHER_ALERT, daySummary, suppliesReady, toggleSupply, useProOps } from '../../data/proOps';
import { dateLabel } from '../../data/schedule';
import { staffLabel } from '../../data/staff';
import { colors, fonts, radius } from '../../theme';
import { useReduceMotion } from '../../theme/useReduceMotion';

type Kind = 'pro' | 'trainer' | 'vet';

/** Supplies checklist, demo weather card and the "Start route / Start day" button. */
export function DayStart({ kind, proId, onStart, label }: { kind: Kind; proId: string; onStart: () => void; label: string }) {
  const ops = useProOps();
  const ready = suppliesReady(kind);
  if (ops.started[proId]) return null;
  return (
    <View style={s.card}>
      <Text accessibilityRole="header" style={s.h}>Start of day</Text>
      <View style={s.weather} accessibilityRole="alert">
        <Text style={{ fontFamily: fonts.bodyBold, fontSize: 13, lineHeight: 19, color: colors.goldDark }}>{WEATHER_ALERT}</Text>
      </View>
      <Text style={s.sub}>Supplies</Text>
      {SUPPLIES[kind].map((it) => {
        const on = !!ops.supplies[it.id];
        return (
          <Pressable key={it.id} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={`${it.label}${it.needed ? '' : ', optional'}`} onPress={() => toggleSupply(it.id)} style={s.row}>
            <View style={[s.box, on ? { backgroundColor: colors.sage, borderColor: colors.sageDark } : null]}>{on ? <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: '#fff' }}>✓</Text> : null}</View>
            <Text style={{ flex: 1, fontFamily: fonts.bodyBold, fontSize: 14.5, color: colors.charcoal }}>{it.label}</Text>
          </Pressable>
        );
      })}
      <Button label={label} height={52} fontSize={15} disabled={!ready} onPress={onStart} />
      {!ready ? <Text style={s.sub}>Tick the required supplies to start. Customers are told you are on the way soon.</Text> : null}
    </View>
  );
}

/** End-of-day numbers from the shared stores. */
export function DaySummary({ proId, unit = 'visits' }: { proId: string; unit?: string }) {
  useProOps();
  const d = daySummary(proId);
  return (
    <View style={s.card}>
      <Text accessibilityRole="header" style={s.h}>End of day</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <Stat v={`${d.done}/${d.total}`} l={`${unit} done`} />
        <Stat v={d.photos} l="photos taken" />
        <Stat v={d.issues} l="issues raised" />
        <Stat v={d.thanks} l="thank-yous" />
      </View>
      {d.reactionLabels.length ? <Text style={s.sub}>Thank-yous from customers: {d.reactionLabels.join(', ')}.</Text> : null}
      <Text style={s.sub}>{d.tomorrow ? `Tomorrow’s first stop: ${dateLabel(d.tomorrow.date)} · ${d.tomorrow.time} · ${d.tomorrow.who}.` : 'No visits yet for tomorrow.'}</Text>
    </View>
  );
}

/** Opens maps.apple.com (iOS) or google.com/maps with the stop's demo address. New tab on the web. */
export function DirectionsButton({ household, compact }: { household: string; compact?: boolean }) {
  const address = directoryFor(household.toLowerCase())?.address;
  if (!address) return null;
  const url = directionsUrl(address, Platform.OS === 'ios' ? 'ios' : 'other');
  const open = () => {
    if (Platform.OS === 'web') (globalThis as { open?: (u: string, t: string, f: string) => void }).open?.(url, '_blank', 'noopener');
    else Linking.openURL(url).catch(() => {});
  };
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={`Directions to ${address}`} onPress={open} style={[s.dir, compact ? { minHeight: 44 } : null]}>
      <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.charcoal }}>Directions</Text>
    </Pressable>
  );
}

/** "Offline · 2 updates waiting" and a small sync animation (static text with reduce motion). */
export function OfflineBanner({ proLabel }: { proLabel?: string }) {
  const ops = useProOps();
  const reduce = useReduceMotion();
  const spin = useSharedValue(0);
  useEffect(() => {
    if (reduce || !ops.syncing) return;
    spin.value = withRepeat(withTiming(360, { duration: 700, easing: Easing.linear }), -1);
  }, [reduce, ops.syncing, spin]);
  const st = useAnimatedStyle(() => ({ transform: [{ rotate: `${spin.value}deg` }] }));
  if (!ops.offline && !ops.syncing) return null;
  const n = ops.queue.length;
  return (
    <View accessibilityRole="alert" accessibilityLiveRegion="polite" style={[s.banner, ops.syncing ? { backgroundColor: colors.sage } : null]}>
      {ops.syncing ? (
        <>
          <Animated.View style={[s.spin, reduce ? null : st]} />
          <Text style={s.bannerTxt}>Back online · syncing {proLabel ?? 'updates'}…</Text>
        </>
      ) : (
        <Text style={s.bannerTxt}>Offline · {n} {n === 1 ? 'update' : 'updates'} waiting</Text>
      )}
    </View>
  );
}
function Stat({ v, l }: { v: string | number; l: string }) {
  return (
    <View accessible accessibilityLabel={`${l}: ${v}`} style={s.stat}>
      <CountUp value={Number(String(v).split('/')[0])} suffix={String(v).includes('/') ? `/${String(v).split('/')[1]}` : ''} style={{ fontFamily: fonts.heading, fontSize: 22, color: colors.charcoal }} />
      <Text style={{ fontFamily: fonts.bodyBold, fontSize: 11.5, color: colors.text3 }}>{l}</Text>
    </View>
  );
}
export const proLabelOf = staffLabel;

const s = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: radius.xl, padding: 16, gap: 10 },
  h: { fontFamily: fonts.bodyXBold, fontSize: 17, color: colors.charcoal },
  sub: { fontFamily: fonts.bodyMedium, fontSize: 12.5, lineHeight: 18, color: colors.text3 },
  weather: { backgroundColor: colors.goldTint, borderRadius: 14, padding: 12 },
  row: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 4 },
  box: { width: 26, height: 26, borderRadius: 8, borderWidth: 2, borderColor: colors.borderStrong, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  stat: { minWidth: 72, flexGrow: 1, backgroundColor: colors.surface, borderRadius: 14, padding: 10, gap: 2 },
  dir: { minHeight: 44, minWidth: 44, paddingHorizontal: 14, borderRadius: 22, borderWidth: 1.5, borderColor: colors.borderStrong, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  banner: { minHeight: 34, backgroundColor: colors.inverse, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 6, paddingHorizontal: 12 },
  bannerTxt: { fontFamily: fonts.bodyXBold, fontSize: 12.5, color: '#fff' },
  spin: { width: 14, height: 14, borderRadius: 7, borderWidth: 2, borderColor: '#fff', borderTopColor: 'transparent' },
});
