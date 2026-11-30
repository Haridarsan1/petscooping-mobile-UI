import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { AnimatedPressable as Pressable } from '../../src/components/motion/AnimatedPressable';
import { Text } from '../../src/components/ScaledText';
import Animated, { FadeInDown, FadeInUp, ZoomIn, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { Image } from 'expo-image';
import { BackButton } from '../../src/components/BackButton';
import { BottomSheet } from '../../src/components/BottomSheet';
import { Button } from '../../src/components/Button';
import { Chip } from '../../src/components/Chip';
import { CheckIcon } from '../../src/components/Icons';
import { api } from '../../src/data/api';
import { petImages } from '../../src/data/images';
import { usePlan } from '../../src/data/planStore';
import { UpcomingVisit } from '../../src/data/types';
import { useApi } from '../../src/data/useApi';
import { DEMO_PRICING_NOTE, quotePlan } from '../../src/pricing';
import { go, useTopPad } from '../../src/nav';
import { colors, fonts, radius, type } from '../../src/theme';
import { useReduceMotion } from '../../src/theme/useReduceMotion';

type SheetKind = 'pause' | 'vac' | 'cancel' | null;
const PAUSE_END: Record<number, number> = { 1: 7, 2: 14, 4: 28 };
const RESUME: Record<number, string> = { 1: 'Mon, Dec 7', 2: 'Mon, Dec 14', 4: 'Mon, Dec 28' };
const SHEET_TITLE = { pause: 'Pause your plan', vac: 'Vacation mode', cancel: 'Cancel plan' } as const;
const REASONS = ['Too expensive', 'Moving away', 'Not using it enough', 'Something else'];

export default function ManagePlan() {
  const top = useTopPad();
  const reduce = useReduceMotion();
  const [plan] = usePlan();
  const quote = quotePlan(plan);
  const visits = useApi<UpcomingVisit[]>(() => api.getUpcomingVisits(), []) ?? [];

  const [sheet, setSheet] = useState<SheetKind>(null);
  const [weeks, setWeeks] = useState(2);
  const [paused, setPaused] = useState<number | null>(null);
  const [vac, setVac] = useState<[number | null, number | null]>([null, null]);
  const [vacSet, setVacSet] = useState<[number, number] | null>(null);
  const [skipped, setSkipped] = useState<Record<string, boolean>>({});
  const [reason, setReason] = useState<string | null>(null);
  const [cancelled, setCancelled] = useState(false);

  const inPause = (v: UpcomingVisit) => paused !== null && (v.month === 11 || v.day < PAUSE_END[paused]);
  const inVac = (v: UpcomingVisit) => !!vacSet && v.month === 12 && v.day >= vacSet[0] && v.day <= vacSet[1];

  const status: [string, string, string] = cancelled
    ? ['Cancelling', colors.surface, colors.text2]
    : paused
      ? ['Paused', colors.goldTint, colors.goldDark]
      : vacSet
        ? ['Vacation set', colors.sageLight, colors.sageDark]
        : ['Active', colors.sageLight, colors.sageDark];

  const banner: [string, string, string] | null = cancelled
    ? null
    : paused
      ? ['Plan paused', `Visits restart ${RESUME[paused]}`, 'Resume now']
      : vacSet
        ? ['Vacation mode on', `Dec ${vacSet[0]} – Dec ${vacSet[1]} · we’ll remind you the day before you’re back`, 'Turn off']
        : null;

  const [a, b] = vac;
  const range: [number, number] | null = a && b ? [Math.min(a, b), Math.max(a, b)] : null;
  const pickDay = (d: number) => {
    if (!a || (a && b)) setVac([d, null]);
    else setVac([a, d]);
  };

  const services = ['Yard care', 'litter care', 'grooming', 'home vet', 'training'].join(' · ');
  const petCount = plan.dogs + plan.cats;

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={{ paddingTop: top, paddingHorizontal: 20, paddingBottom: 40, gap: 16 }} showsVerticalScrollIndicator={false}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <BackButton label="Back to Home" fallback="/" />
          <Text accessibilityRole="header" style={type.h1}>Manage plan</Text>
        </View>

        {banner ? (
          <Animated.View entering={FadeInUp.duration(400)} style={styles.banner}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: '#fff' }}>{banner[0]}</Text>
              <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.textOnDark2 }}>{banner[1]}</Text>
            </View>
            <Pressable accessibilityRole="button" onPress={() => { setPaused(null); setVacSet(null); }} style={styles.bannerBtn}>
              <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.charcoal }}>{banner[2]}</Text>
            </Pressable>
          </Animated.View>
        ) : null}

        <Animated.View entering={FadeInDown.duration(500)} style={styles.summary}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <View style={{ gap: 2 }}>
              <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>
                Rivera household · {petCount} {petCount === 1 ? 'pet' : 'pets'}
              </Text>
              <Text style={{ fontFamily: fonts.heading, fontSize: 26, color: colors.charcoal }}>
                ${quote.total}
                <Text style={{ fontFamily: fonts.bodyBold, fontSize: 14, color: colors.text3 }}> / month</Text>
              </Text>
            </View>
            <View style={{ borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6, backgroundColor: status[1] }}>
              <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 12, color: status[2] }}>{status[0]}</Text>
            </View>
          </View>
          <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>{services} · demo pricing</Text>
          <Pressable accessibilityRole="link" onPress={() => go('/services')} style={{ minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' }}>
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.coral }}>Change services</Text>
          </Pressable>
        </Animated.View>

        <Animated.View entering={FadeInDown.duration(500).delay(80)} style={{ flexDirection: 'row', gap: 10 }}>
          <Tile label="Pause" bg={colors.goldTint} fg={colors.goldDark} onPress={() => setSheet('pause')}>
            <Svg width={22} height={22} viewBox="0 0 24 24" fill={colors.goldDark}>
              <Rect x={6} y={5} width={4} height={14} rx={1.5} />
              <Rect x={14} y={5} width={4} height={14} rx={1.5} />
            </Svg>
          </Tile>
          <Tile label="Vacation" bg={colors.sageLight} fg={colors.sageDark} onPress={() => setSheet('vac')}>
            <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={colors.sageDark} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <Path d="M3 20h18M5 20l7-14 7 14M12 6v-3" />
            </Svg>
          </Tile>
          <Tile label="Cancel" bg="#fff" fg={colors.text2} onPress={() => setSheet('cancel')}>
            <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={colors.text2} strokeWidth={2} strokeLinecap="round">
              <Circle cx={12} cy={12} r={8} />
              <Path d="M9 9l6 6M15 9l-6 6" />
            </Svg>
          </Tile>
        </Animated.View>

        <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.charcoal, marginTop: 6 }}>Upcoming visits</Text>
        {visits.map((v, i) => {
          const skip = !!skipped[v.id];
          const held = inPause(v) || inVac(v) || cancelled;
          const off = skip || held;
          return (
            <Animated.View key={v.id} entering={FadeInDown.duration(450).delay(120 + i * 60)} style={[styles.visit, { backgroundColor: off ? colors.surface : colors.card }]}>
              <Image source={petImages[v.image]} style={{ width: 44, height: 44, borderRadius: 14 }} accessibilityLabel="" />
              <View style={{ flex: 1, gap: 2, minWidth: 0 }}>
                <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, textDecorationLine: off ? 'line-through' : 'none', color: off ? colors.text3 : colors.charcoal }}>{v.title}</Text>
                <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 12.5, color: colors.text3 }}>{v.when}</Text>
              </View>
              {held ? (
                <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 12, color: colors.goldDark }}>{cancelled ? 'Cancelled' : inPause(v) ? 'Paused' : 'Vacation'}</Text>
              ) : (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${skip ? 'Undo skip' : 'Skip'}: ${v.title}, ${v.when}`}
                  onPress={() => setSkipped({ ...skipped, [v.id]: !skip })}
                  style={[styles.skipBtn, { borderColor: skip ? colors.charcoal : colors.borderStrong, backgroundColor: skip ? colors.inverse : colors.card }]}
                >
                  <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: skip ? '#fff' : colors.charcoal }}>{skip ? 'Undo' : 'Skip'}</Text>
                </Pressable>
              )}
            </Animated.View>
          );
        })}
        <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 12, lineHeight: 18, color: colors.text3 }}>
          {DEMO_PRICING_NOTE} How skips, pauses and cancellations affect billing is set by PawKeep’s approved service agreement. Everything here can be done online, any time.
        </Text>
      </ScrollView>

      <BottomSheet visible={sheet !== null} onClose={() => setSheet(null)} title={sheet ? (cancelled && sheet === 'cancel' ? 'Cancel plan' : SHEET_TITLE[sheet]) : undefined}>
        {sheet === 'pause' && (
          <View style={{ gap: 14 }}>
            <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.text2 }}>All visits stop, then restart automatically. Lessons and chat stay on.</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {[1, 2, 4].map((w) => (
                <Chip key={w} square flex height={46} label={`${w} ${w === 1 ? 'week' : 'weeks'}`} selected={weeks === w} onPress={() => setWeeks(w)} />
              ))}
            </View>
            <PauseBar weeks={weeks} reduce={reduce} />
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal }}>Resumes {RESUME[weeks]}</Text>
            <Button label="Pause plan" variant="dark" height={54} fontSize={15} onPress={() => { setPaused(weeks); setVacSet(null); setSheet(null); }} />
          </View>
        )}

        {sheet === 'vac' && (
          <View style={{ gap: 10 }}>
            <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.text2 }} accessibilityLiveRegion="polite">
              {range ? `Dec ${range[0]} – Dec ${range[1]}: visits in this range are skipped.` : a ? 'Now tap your return date.' : 'Tap the day you leave.'}
            </Text>
            <View style={styles.calGrid}>
              {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
                <Text key={i} style={styles.calHead}>{d}</Text>
              ))}
              {[0, 1].map((i) => <View key={`b${i}`} style={styles.calCell} />)}
              {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => {
                const lo = a && b ? Math.min(a, b) : a;
                const hi = a && b ? Math.max(a, b) : a;
                const inR = !!a && !!lo && d >= lo && d <= (hi ?? lo);
                const edge = d === a || d === b;
                return (
                  <Pressable
                    key={d}
                    accessibilityRole="button"
                    accessibilityLabel={`December ${d}`}
                    accessibilityState={{ selected: edge }}
                    onPress={() => pickDay(d)}
                    style={[styles.calCell, { borderRadius: edge ? 22 : 10, backgroundColor: edge ? colors.sage : inR ? '#D3E3D5' : 'transparent' }]}
                  >
                    <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: edge ? '#fff' : colors.charcoal }}>{d}</Text>
                  </Pressable>
                );
              })}
            </View>
            <Button
              label="Set vacation mode"
              variant="dark"
              height={54}
              fontSize={15}
              disabled={!range}
              onPress={() => { if (range) { setVacSet(range); setPaused(null); setSheet(null); } }}
            />
          </View>
        )}

        {sheet === 'cancel' && !cancelled && (
          <View style={{ gap: 12 }}>
            <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.text2 }}>We’re sorry to see you go. What’s the main reason? (optional)</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {REASONS.map((r) => (
                <Chip key={r} label={r} height={44} selected={reason === r} onPress={() => setReason(r)} />
              ))}
            </View>
            <View style={styles.pauseOffer}>
              <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.goldDark }}>Need a break instead?</Text>
              <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.goldDark }}>Pause for up to 4 weeks and keep your pets’ lessons, passports and history.</Text>
              <Pressable accessibilityRole="button" onPress={() => setSheet('pause')} style={styles.pauseInstead}>
                <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.goldDark }}>Pause instead</Text>
              </Pressable>
            </View>
            <Button label="Cancel my plan" variant="outline" height={54} fontSize={15} onPress={() => { setCancelled(true); setPaused(null); setVacSet(null); }} />
          </View>
        )}

        {sheet === 'cancel' && cancelled && (
          <View style={{ alignItems: 'center', gap: 10, paddingVertical: 8 }}>
            <Animated.View entering={ZoomIn.duration(450)} style={styles.doneDot}>
              <CheckIcon size={30} color={colors.sageDark} strokeWidth={2.6} />
            </Animated.View>
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.charcoal }}>Cancellation requested</Text>
            <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 19.5, color: colors.text2, textAlign: 'center' }}>
              No phone call needed. We’ll email your confirmation and final dates. Your pets’ passports and records stay available to download.
            </Text>
            <Button label="Done" variant="dark" height={48} fontSize={14} onPress={() => setSheet(null)} />
          </View>
        )}
      </BottomSheet>
    </View>
  );
}

function Tile({ children, label, bg, fg, onPress }: { children: React.ReactNode; label: string; bg: string; fg: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={[styles.tile, { backgroundColor: bg }]}>
      {children}
      <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: fg }}>{label}</Text>
    </Pressable>
  );
}

function PauseBar({ weeks, reduce }: { weeks: number; reduce: boolean }) {
  const w = useSharedValue(weeks / 4);
  React.useEffect(() => {
    w.value = reduce ? weeks / 4 : withTiming(weeks / 4, { duration: 600 });
  }, [weeks, reduce, w]);
  const bar = useAnimatedStyle(() => ({ width: `${w.value * 100}%` }));
  return (
    <View style={{ gap: 6 }}>
      <View style={{ height: 34, borderRadius: 10, backgroundColor: colors.card, overflow: 'hidden' }} accessibilityLabel={`Paused for ${weeks} ${weeks === 1 ? 'week' : 'weeks'}`}>
        <Animated.View style={[{ position: 'absolute', left: 0, top: 0, bottom: 0, borderRadius: 10, backgroundColor: '#E6C473' }, bar]} />
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {['Nov 30', 'Dec 14', 'Dec 28'].map((d) => (
          <Text key={d} style={{ fontFamily: fonts.bodyBold, fontSize: 11.5, color: colors.text3 }}>{d}</Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.cream },
  banner: { backgroundColor: colors.inverse, borderRadius: radius.lg, paddingVertical: 14, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12 },
  bannerBtn: { minHeight: 44, paddingHorizontal: 14, borderRadius: 999, backgroundColor: colors.card, justifyContent: 'center' },
  summary: { backgroundColor: colors.card, borderRadius: 24, padding: 18, gap: 10 },
  tile: { flex: 1, height: 96, borderRadius: 20, alignItems: 'center', justifyContent: 'center', gap: 8 },
  visit: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: radius.lg, paddingVertical: 12, paddingHorizontal: 14 },
  skipBtn: { minHeight: 44, minWidth: 64, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  calGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  calHead: { width: `${100 / 7}%`, textAlign: 'center', fontFamily: fonts.bodyXBold, fontSize: 11.5, color: colors.text3, paddingBottom: 4 },
  calCell: { width: `${100 / 7}%`, height: 44, alignItems: 'center', justifyContent: 'center' },
  pauseOffer: { backgroundColor: colors.goldTint, borderRadius: 16, padding: 14, gap: 8 },
  pauseInstead: { alignSelf: 'flex-start', minHeight: 44, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1.5, borderColor: colors.goldDark, justifyContent: 'center' },
  doneDot: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.sageLight, alignItems: 'center', justifyContent: 'center' },
});
