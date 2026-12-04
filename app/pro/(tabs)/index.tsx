import React from 'react';
import { ScreenSkeleton } from '../../../src/components/ScreenSkeleton';
import { StyleSheet, View } from 'react-native';
import { AnimatedPressable as Pressable } from '../../../src/components/motion/AnimatedPressable';
import { Text } from '../../../src/components/ScaledText';
import Animated, { FadeInDown, useAnimatedProps, useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Circle, G, Path, Text as SvgText } from 'react-native-svg';
import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import { withAccountKey } from '../../../src/components/withAccountKey';
import { TrainerToday, VetToday } from '../../../src/components/pro/RoleDays';
import { useAccount } from '../../../src/data/session';
import { serviceColor, serviceKeyOf } from '../../../src/theme/serviceColors';
import { reorderStop, useSchedule } from '../../../src/data/schedule';
import { Celebration } from '../../../src/components/juicy/Celebration';
import { PullToRefresh } from '../../../src/components/motion/PullToRefresh';
import { pushToast } from '../../../src/data/ui';
import { ProgressRing } from '../../../src/components/motion/ProgressRing';
import { announce } from '../../../src/a11y';
import { startDay } from '../../../src/data/proOps';
import { ExpiryBanner } from '../../../src/components/pro/ExpiryBanner';
import { DayStart, DaySummary, DirectionsButton } from '../../../src/components/pro/DayParts';
import { api } from '../../../src/data/api';
import { petImages } from '../../../src/data/images';
import { proStore, stopStatuses } from '../../../src/data/proStore';
import { useApi } from '../../../src/data/useApi';
import { go, useTopPad } from '../../../src/nav';
import { colors, fonts, radius } from '../../../src/theme';
import { useLoop } from '../../../src/theme/useLoop';
import { useReduceMotion } from '../../../src/theme/useReduceMotion';
import { Badge } from '../../../src/components/Badge';
import { EmptyState } from '../../../src/components/EmptyState';
import { useScreenState } from '../../../src/data/demoState';
import { TODAY_LABEL } from '../../../src/data/today';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const PINS: [number, number][] = [[30, 40], [80, 92], [200, 66], [290, 40], [330, 92]];

export default withAccountKey(ProHome);

function ProHome() {
  const role = useAccount()?.role;
  if (role === 'trainer') return <TrainerToday />;
  if (role === 'vet') return <VetToday />;
  return <StaffToday />;
}

function StaffToday() {
  const me = useAccount();
  const top = useTopPad(4);
  const reduce = useReduceMotion();
  const sched = useSchedule();
  const data = useApi(() => api.getRoute(), [sched.visits]);
  const { onRoute, completed: pc } = proStore.use();
  const march = useLoop(900, 0);
  const dash = useAnimatedProps(() => ({ strokeDashoffset: -24 * march.value }));
  const beat = useLoop(1400, 0);
  const beatStyle = useAnimatedStyle(() => ({ opacity: 0.7 * (1 - beat.value), transform: [{ scale: 1 + beat.value }] }));
  const [dayDone, setDayDone] = React.useState(false);
  const mode = useScreenState();
  if (!data || mode === 'loading') return <ScreenSkeleton variant="pro" />;
  if (mode === 'empty' || data.stops.length === 0) return <View style={[styles.root, { paddingTop: top + 40, paddingHorizontal: 20 }]}><EmptyState title="No visits today" body="Enjoy the quiet. New visits appear here." action="See schedule" onAction={() => go('/pro/schedule')} /></View>;

  const completed = { ...pc, ...Object.fromEntries(sched.visits.filter((v) => v.status === 'done').map((v) => [v.id, true])) };
  const status = stopStatuses(completed, data.stops);
  const remaining = data.stops.filter((s) => status[s.id] !== 'done').length;
  const nextStop = data.stops.find((s) => status[s.id] === 'next');
  const upcomingIds = data.stops.filter((s) => status[s.id] !== 'done').map((s) => s.id);

  return (
    <View style={styles.root}>
      <PullToRefresh onRefresh={() => new Promise<void>((r) => setTimeout(() => { pushToast('Route is up to date'); r(); }, 900))} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 }}>
        <View style={[styles.head, { paddingTop: top + 4 }]}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={{ fontFamily: fonts.heading, fontSize: 15, color: colors.onFill }}>PawKeep</Text>
              <View style={styles.pro}><Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.onFill }}>PRO</Text></View>
            </View>
            <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.textOnDark2 }}>{TODAY_LABEL}</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
            <View style={{ backgroundColor: colors.card, borderRadius: 999 }}>
              <ProgressRing value={data.stops.length - remaining} total={data.stops.length} size={108} stroke={13} />
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <Text accessibilityRole="header" style={{ fontFamily: fonts.heading, fontSize: 22, color: colors.onFill }}>{data.stops.length} visits today</Text>
              <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.textOnDark2 }}>
                {data.profile.route} · {data.profile.hours} · {remaining} to go
              </Text>
              {nextStop ? (
                <Text accessibilityLiveRegion="polite" style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.onFill }}>
                  Next: {nextStop.time}{nextStop.eta ? ` · ${nextStop.eta}` : ''}
                </Text>
              ) : (
                <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.onFill }}>Route complete</Text>
              )}
            </View>
          </View>
          <View style={styles.map} accessible accessibilityLabel={`Route map with ${data.stops.length} stops`}>
            <Svg viewBox="0 0 350 120" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" style={StyleSheet.absoluteFill}>
              <G stroke={colors.routeRoad} strokeWidth={8} fill="none" strokeLinecap="round">
                <Path d="M-10 40H360" /><Path d="M-10 92H360" /><Path d="M80 -10V130" /><Path d="M200 -10V130" /><Path d="M290 -10V130" />
              </G>
              <AnimatedPath d="M30 40H80V92H200V40H290V92H330" fill="none" stroke={colors.pink} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="8 10" animatedProps={reduce ? undefined : dash} />
              <G>
                {PINS.slice(0, data.stops.length).map(([x, y], i) => {
                  const st = status[data.stops[i].id];
                  // a filled circle in the visit's service color with the number on it; the current stop is coral
                  const svc = serviceKeyOf(data.stops[i].service);
                  const fill = st === 'next' ? colors.coralFill : serviceColor(svc).fill;
                  const ink = st !== 'next' && svc === 'groom' ? colors.onBright : colors.onFill; // dark number on the bright sunny fill, white on the rest
                  return (
                    <G key={i} opacity={st === 'done' ? 0.6 : 1}>
                      <Circle cx={x} cy={y} r={11} fill={fill} stroke={colors.onFill} strokeWidth={1.5} />
                      <SvgText x={x} y={y + 4} fontFamily={fonts.bodyXBold} fontSize={12} textAnchor="middle" fill={ink}>{i + 1}</SvgText>
                    </G>
                  );
                })}
              </G>
            </Svg>
          </View>
          <View accessibilityRole="text" style={[styles.start, { backgroundColor: onRoute ? colors.sageDark : colors.routeIdle }]}>
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.onFill }}>{onRoute ? 'On route · customers notified' : 'Not started · see start of day below'}</Text>
          </View>
        </View>

        <View style={{ paddingHorizontal: 16, paddingTop: 18, gap: 10 }}>
          {me ? <ExpiryBanner staffId={me.id} /> : null}
          <DayStart kind="pro" proId={me?.id ?? 'pro-a07'} label="Start route" onStart={() => startDay(me?.id ?? 'pro-a07')} />
          {data.stops.map((s, i) => {
            const st = status[s.id];
            const isNext = st === 'next';
            const hue = serviceColor(serviceKeyOf(s.service));
            return (
              <Animated.View
                key={s.id}
                entering={reduce ? undefined : FadeInDown.springify().damping(10).stiffness(170).delay(100 + i * 35)}
                style={[styles.card, { borderColor: isNext ? colors.charcoal : 'transparent', borderLeftColor: hue.fill, borderLeftWidth: 6, opacity: st === 'done' ? 0.7 : 1 }]}
                accessible={!isNext}
                accessibilityLabel={`${s.time} ${s.service}. ${s.who}. ${st === 'done' ? 'Completed' : isNext ? `Next, ${s.eta}` : 'Upcoming'}`}
              >
                <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
                  {s.image ? (
                    <Image source={petImages[s.image]} style={styles.thumb} accessibilityLabel="" />
                  ) : (
                    <View style={[styles.thumb, { backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' }]}>
                      <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.text2 }}>{s.count}</Text>
                    </View>
                  )}
                  <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                      <Text style={{ flex: 1, fontFamily: fonts.bodyXBold, fontSize: 15, color: hue.ink }}>{s.service}</Text>
                      <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 18, color: colors.charcoal }}>{s.time}</Text>
                    </View>
                    <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.text2 }}>{s.who}</Text>
                  </View>
                </View>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  <Badge label={st === 'done' ? 'Completed' : isNext ? `Next · ${s.eta}` : 'Upcoming'} tone={st === 'done' ? 'leaf' : isNext ? 'coral' : 'neutral'} small />
                  {s.flags.map((f) => (
                    <Badge key={f} label={f} tone="gold" small />
                  ))}
                </View>
                <DirectionsButton household={s.household} />
                {st !== 'done' && upcomingIds.length > 1 ? (
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Move ${s.service} earlier`}
                      disabled={upcomingIds[0] === s.id}
                      onPress={() => { reorderStop(s.id, -1); announce(`${s.service} moved earlier`); }}
                      style={[styles.move, upcomingIds[0] === s.id && { opacity: 0.4 }]}
                    >
                      <Text style={styles.moveText}>Earlier ↑</Text>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Move ${s.service} later`}
                      disabled={upcomingIds[upcomingIds.length - 1] === s.id}
                      onPress={() => { reorderStop(s.id, 1); announce(`${s.service} moved later`); }}
                      style={[styles.move, upcomingIds[upcomingIds.length - 1] === s.id && { opacity: 0.4 }]}
                    >
                      <Text style={styles.moveText}>Later ↓</Text>
                    </Pressable>
                  </View>
                ) : null}
                {isNext ? (
                  <Pressable accessibilityRole="button" accessibilityLabel={`Open visit: ${s.service}, ${s.who}`} onPress={() => go(`/pro/visit/${s.id}`)} style={styles.open}>
                    <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 18, color: colors.onFill }}>Open visit</Text>
                  </Pressable>
                ) : null}
              </Animated.View>
            );
          })}
          <DaySummary proId={me?.id ?? 'pro-a07'} />
          {remaining === 0 ? (
            <Text accessibilityLiveRegion="polite" style={{ fontFamily: fonts.bodyBold, fontSize: 14, color: colors.sageDark, textAlign: 'center', paddingVertical: 12 }}>All visits done. Thank you for today.</Text>
          ) : null}
        </View>
      </PullToRefresh>
      <Celebration visible={remaining === 0 && !dayDone && data.stops.length > 0} tone="leaf" mascot={false} title="Route complete" subtitle="Thank you for today." number={data.stops.length} unit="visits done" onContinue={() => setDayDone(true)} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  head: { backgroundColor: colors.inverse, paddingHorizontal: 20, paddingBottom: 20, gap: 16, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  pro: { backgroundColor: colors.coralFill, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  map: { height: 120, borderRadius: 18, backgroundColor: colors.routeBg, overflow: 'hidden' },
  start: { height: 52, borderRadius: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  card: { backgroundColor: colors.card, borderRadius: radius.xl, padding: 14, gap: 10, borderWidth: 2 },
  thumb: { width: 52, height: 52, borderRadius: 16 },
  chip: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  move: { flex: 1, minHeight: 44, borderRadius: 14, borderWidth: 1.5, borderColor: colors.borderStrong, alignItems: 'center', justifyContent: 'center' },
  moveText: { fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal },
  open: { height: 60, borderRadius: 16, backgroundColor: colors.coralFill, alignItems: 'center', justifyContent: 'center' },
});
