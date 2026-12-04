import React, { useState } from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { AnimatedPressable as Pressable } from '../../src/components/motion/AnimatedPressable';
import { Text } from '../../src/components/ScaledText';
import Animated, { FadeInDown, useAnimatedStyle } from 'react-native-reanimated';
import { Image } from 'expo-image';
import { AdminShell } from '../../src/components/AdminShell';
import { DispatchKind } from '../../src/data/adminContent';
import { api } from '../../src/data/api';
import { momentsStore, setStorm } from '../../src/data/moments';
import { useCan } from '../../src/data/session';
import { go } from '../../src/nav';
import { petImages } from '../../src/data/images';
import { useApi } from '../../src/data/useApi';
import { colors, fonts, radius, type, cardEdge } from '../../src/theme';
import { useLoop } from '../../src/theme/useLoop';
import { useReduceMotion } from '../../src/theme/useReduceMotion';
import { TODAY_LONG } from '../../src/data/today';

const CHIP: Record<DispatchKind, [string, string]> = { issue: [colors.pinkTint, colors.coralPressed], done: [colors.sageLight, colors.sageDark], live: [colors.inverse, colors.onFill], sched: [colors.surface, colors.text2] };
type Filter = 'all' | 'live' | 'issues';

export default function AdminDashboard() {
  const reduce = useReduceMotion();
  const { width } = useWindowDimensions();
  const data = useApi(() => api.getAdminDashboard(), []);
  const [filter, setFilter] = useState<Filter>('all');
  const { storm } = momentsStore.use();
  const canStorm = useCan('storm.toggle');
  const stack = width < 1200;

  return (
    <AdminShell active="dash">
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: 16 }}>
        <View style={{ gap: 4 }}>
          <Text style={{ fontFamily: fonts.bodyBold, fontSize: 14, color: colors.text3 }}>{TODAY_LONG} · Austin, TX</Text>
          <Text accessibilityRole="header" style={[type.h1, { fontSize: 28 }]}>Today’s operations</Text>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
          <View style={styles.demo}><Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.goldDark }}>Demo data</Text></View>
          <Pressable accessibilityRole="button" accessibilityState={{ selected: storm, disabled: !canStorm }} disabled={!canStorm} onPress={() => setStorm(!storm)} style={[styles.stormBtn, !canStorm ? { opacity: 0.5 } : null]}>
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal }}>{!canStorm ? 'Storm mode: admin only' : storm ? 'Turn off storm mode' : 'Weather reschedule'}</Text>
          </Pressable>
        </View>
      </View>

      {storm ? (
        <Animated.View entering={FadeInDown.duration(400)} style={styles.storm} accessibilityLiveRegion="polite">
          <View style={{ flex: 1, minWidth: 240, gap: 2 }}>
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.onFill }}>Storm mode on for Austin south</Text>
            <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.textOnDark2 }}>
              The next yard visit for each household moves to the next free slot. Owners get one message with the new time. Farewell households are excluded.
            </Text>
          </View>
          <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.pink }}>Messages sent · see each customer’s Updates</Text>
        </Animated.View>
      ) : null}

      {data ? (
        <>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
            {data.kpis.map((k, i) => (
              <Animated.View key={k.label} entering={reduce ? undefined : FadeInDown.duration(500).delay(50 + i * 60)} style={styles.kpi}>
                <Text style={{ fontFamily: fonts.bodyBold, fontSize: 13, color: colors.text3 }}>{k.label}</Text>
                <Text style={{ fontFamily: fonts.heading, fontSize: 30, color: colors.charcoal }}>{k.value}</Text>
                <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>{k.note}</Text>
              </Animated.View>
            ))}
          </View>

          <View style={{ flexDirection: stack ? 'column' : 'row', gap: 22, alignItems: 'flex-start' }}>
            <Animated.View entering={reduce ? undefined : FadeInDown.duration(500).delay(200)} style={[styles.panel, { flex: stack ? undefined : 1, width: stack ? '100%' : undefined, padding: 20, gap: 14 }]}>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                <Text accessibilityRole="header" style={{ fontFamily: fonts.bodyXBold, fontSize: 18, color: colors.charcoal }}>Dispatch board</Text>
                <View accessibilityRole="tablist" style={styles.tabs}>
                  {([['all', 'All'], ['live', 'Live'], ['issues', 'Issues']] as [Filter, string][]).map(([id, l]) => (
                    <Pressable key={id} accessibilityRole="tab" accessibilityState={{ selected: filter === id }} onPress={() => setFilter(id)} style={[styles.tab, filter === id ? { backgroundColor: colors.card } : null]}>
                      <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: filter === id ? colors.charcoal : colors.text3 }}>{l}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1 }}>
                <View style={{ minWidth: 620, flex: 1 }} accessibilityRole="list">
                  <View style={styles.tr}>
                    {['Time', 'Household', 'Service', 'Care Pro', 'Status'].map((h, i) => (
                      <Text key={h} style={[styles.th, COLS[i]]}>{h}</Text>
                    ))}
                  </View>
                  {data.dispatch
                    .filter((r) => filter === 'all' || (filter === 'live' && r.kind === 'live') || (filter === 'issues' && r.kind === 'issue'))
                    .map((r) => (
                      <Pressable key={r.id} accessibilityRole="link" accessibilityLabel={`${r.time} ${r.household}, ${r.service}, ${r.pro}, ${r.status}. Open customer.`} onPress={() => go(`/admin/customers/${r.householdKey}`)} style={[styles.tr, { borderTopWidth: 1, borderTopColor: colors.border, minHeight: 48 }]}>
                        <Text style={[styles.td, COLS[0], { fontFamily: fonts.bodyXBold }]}>{r.time}</Text>
                        <Text style={[styles.td, COLS[1]]}>{r.household}</Text>
                        <Text style={[styles.td, COLS[2]]}>{r.service}</Text>
                        <Text style={[styles.td, COLS[3], { color: colors.text2 }]}>{r.pro}</Text>
                        <View style={COLS[4]}>
                          <View style={[styles.status, { backgroundColor: CHIP[r.kind][0] }]}>
                            {r.kind === 'live' ? <LiveDot reduce={reduce} /> : null}
                            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: CHIP[r.kind][1] }}>{r.status}</Text>
                          </View>
                        </View>
                      </Pressable>
                    ))}
                </View>
              </ScrollView>
            </Animated.View>

            <Animated.View entering={reduce ? undefined : FadeInDown.duration(500).delay(300)} style={{ width: stack ? '100%' : 340, gap: 16 }}>
              <View style={[styles.panel, { padding: 18, gap: 12 }]}>
                <Text accessibilityRole="header" style={styles.h2}>Issues queue</Text>
                {data.issues.map((i) => (
                  <View key={i.title} style={[styles.issue, { backgroundColor: i.urgent ? colors.pinkTint : colors.surface }]}>
                    <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: i.urgent ? colors.coralPressed : colors.charcoal }}>{i.title}</Text>
                    <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text2 }}>{i.body}</Text>
                    {i.foot ? <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.text2 }}>{i.foot}</Text> : null}
                  </View>
                ))}
              </View>
              <View style={[styles.panel, { backgroundColor: colors.sageLight, padding: 18, gap: 10 }]}>
                <Pressable accessibilityRole="link" accessibilityLabel="Farewell cases, priority. Open the case checklist." onPress={() => go('/admin/farewell')}><Text accessibilityRole="header" style={[styles.h2, { color: colors.sageDark }]}>Farewell cases · priority</Text></Pressable>
                <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center', backgroundColor: colors.card, borderRadius: 14, padding: 12 }}>
                  <Image source={petImages.pepper} style={[{ width: 48, height: 48, borderRadius: 14, opacity: 0.8 }]} accessibilityLabel="" />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal }}>Pepper · Lee household</Text>
                    <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text2 }}>Coordinator assigned · home vet visit being arranged with an independent licensed veterinarian</Text>
                  </View>
                </View>
                <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 18, color: colors.sageDark }}>Messages, reminders and promotions for this pet are paused automatically.</Text>
              </View>
              <View style={[styles.panel, { padding: 18, gap: 8 }]}>
                <Text accessibilityRole="header" style={styles.h2}>Waitlist demand</Text>
                <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>Uncovered ZIPs with the most signups this week</Text>
                {data.waitlist.map(([z, n]) => (
                  <View key={z} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal }}>{z}</Text>
                    <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.charcoal }}>{n}</Text>
                  </View>
                ))}
              </View>
            </Animated.View>
          </View>
        </>
      ) : null}
    </AdminShell>
  );
}

function LiveDot({ reduce }: { reduce: boolean }) {
  const p = useLoop(1400, 0);
  const s = useAnimatedStyle(() => ({ opacity: 0.7 * (1 - p.value), transform: [{ scale: 1 + p.value }] }));
  return (
    <View style={{ width: 7, height: 7 }}>
      {reduce ? null : <Animated.View style={[StyleSheet.absoluteFill, { borderRadius: 4, backgroundColor: colors.coralFill }, s]} />}
      <View style={[StyleSheet.absoluteFill, { borderRadius: 4, backgroundColor: colors.coralFill }]} />
    </View>
  );
}

const COLS = [{ width: 70 }, { flex: 1.3 }, { flex: 1.2 }, { flex: 1.2 }, { flex: 1.1 }] as const;

const styles = StyleSheet.create({
  demo: { backgroundColor: colors.goldTint, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8 },
  stormBtn: { minHeight: 44, paddingHorizontal: 18, borderRadius: 999, borderWidth: 1.5, borderColor: colors.charcoal, justifyContent: 'center' },
  storm: { backgroundColor: colors.inverse, borderRadius: radius.lg, paddingVertical: 16, paddingHorizontal: 20, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  kpi: { flexGrow: 1, flexBasis: 190, backgroundColor: colors.card, borderRadius: 20, padding: 18, gap: 4, ...cardEdge },
  panel: { backgroundColor: colors.card, borderRadius: radius.xl, ...cardEdge },
  tabs: { flexDirection: 'row', backgroundColor: colors.surface, borderRadius: 14, padding: 4, gap: 4 },
  tab: { minHeight: 44, paddingHorizontal: 14, borderRadius: 10, justifyContent: 'center' },
  tr: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, gap: 8 },
  th: { paddingVertical: 10, fontFamily: fonts.bodyXBold, fontSize: 13, textTransform: 'uppercase', letterSpacing: 0.7, color: colors.text3 },
  td: { paddingVertical: 14, fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.charcoal },
  status: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  h2: { fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.charcoal },
  issue: { borderRadius: 14, padding: 12, gap: 3 },
});
